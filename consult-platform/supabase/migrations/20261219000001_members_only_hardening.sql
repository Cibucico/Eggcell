-- Hardening from the December 2026 security review.
--
-- On a members-only site (iNkqubo) the contact, booking and investor forms and
-- the live sessions are for approved members only. The website already
-- enforces that, but the database still accepted these rows from anyone
-- holding the public (publishable) key, so a script could fill the admin
-- inboxes or take seats without ever being approved.
--
-- The rule is switched on per project with one setting, so other brands that
-- share this schema keep their public forms:
--   insert into private.settings (key, value) values ('members_only', 'true')
--   on conflict (key) do update set value = excluded.value;
-- Without that row nothing changes.

create table if not exists private.settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
-- Only the database owner (and the secret key) may read or change settings.
revoke all on private.settings from public, anon, authenticated;

create or replace function private.members_only()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select value = 'true' from private.settings where key = 'members_only'), false);
$$;

-- Staff always count as approved; members once an admin approved them.
create or replace function private.is_approved_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and (role in ('admin', 'editor') or verification_status = 'approved')
  );
$$;

revoke execute on function private.members_only() from public;
revoke execute on function private.is_approved_member() from public;
grant execute on function private.members_only() to anon, authenticated, service_role;
grant execute on function private.is_approved_member() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Lead forms
-- ---------------------------------------------------------------------------
drop policy if exists "enquiries: anyone can submit" on public.enquiries;
create policy "enquiries: anyone can submit" on public.enquiries
  for insert to anon, authenticated
  with check (
    status = 'new' and admin_notes is null and consent
    and (user_id is null or user_id = (select auth.uid()))
    and (not (select private.members_only()) or (select private.is_approved_member()))
  );

drop policy if exists "bookings: anyone can request" on public.bookings;
create policy "bookings: anyone can request" on public.bookings
  for insert to anon, authenticated
  with check (
    status = 'requested' and admin_notes is null and meeting_link is null and consent
    and (user_id is null or user_id = (select auth.uid()))
    and (not (select private.members_only()) or (select private.is_approved_member()))
  );

drop policy if exists "investor_leads: anyone can submit" on public.investor_leads;
create policy "investor_leads: anyone can submit" on public.investor_leads
  for insert to anon, authenticated
  with check (
    status = 'new' and admin_notes is null and consent
    and (not (select private.members_only()) or (select private.is_approved_member()))
  );

-- ---------------------------------------------------------------------------
-- Live sessions: on a members-only site only approved members take a seat.
-- Same function as before, plus that one check.
-- ---------------------------------------------------------------------------
create or replace function public.register_for_live_session(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_session public.live_sessions%rowtype;
  v_taken integer;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if private.members_only() and not private.is_approved_member() then
    raise exception 'NOT_APPROVED' using errcode = '42501';
  end if;
  -- Lock the session row so two people cannot take the last place at once.
  select * into v_session from public.live_sessions
    where id = p_session_id and published for update;
  if not found then
    raise exception 'SESSION_NOT_FOUND';
  end if;
  if v_session.starts_at + make_interval(mins => v_session.duration_minutes) < now() then
    raise exception 'SESSION_ENDED';
  end if;
  if v_session.price_cents > 0 then
    -- Paid sessions are joined by paying for an order.
    raise exception 'SESSION_PAID';
  end if;
  if exists (select 1 from public.live_registrations where user_id = v_user and session_id = p_session_id) then
    return;
  end if;
  if v_session.capacity is not null then
    select count(*) into v_taken from public.live_registrations where session_id = p_session_id;
    if v_taken >= v_session.capacity then
      raise exception 'SESSION_FULL';
    end if;
  end if;
  insert into public.live_registrations (user_id, session_id) values (v_user, p_session_id);
end;
$$;
revoke execute on function public.register_for_live_session(uuid) from public, anon;
grant execute on function public.register_for_live_session(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Chat: the tables are reached only through the server (secret key) and by
-- admins. Remove the broad table rights Supabase grants by default, so a
-- future policy mistake cannot expose them to visitors.
-- ---------------------------------------------------------------------------
revoke all on public.chat_conversations, public.chat_messages from anon;
revoke insert, delete, truncate, references, trigger on public.chat_conversations from authenticated;
revoke update, delete, truncate, references, trigger on public.chat_messages from authenticated;
