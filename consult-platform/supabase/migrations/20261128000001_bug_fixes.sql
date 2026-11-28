-- Fixes from the November 2026 bug review.

-- ---------------------------------------------------------------------------
-- Discount codes: enforce max_uses when the order is created, not only when it
-- is paid. Orders waiting for payment hold a use for two hours, and the code's
-- row is locked so two checkouts at the same moment cannot both take the last
-- use.
-- ---------------------------------------------------------------------------
create or replace function public.create_order(
  p_user_id uuid, p_kind public.order_kind, p_item_id uuid, p_code text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_subtotal integer;
  v_description text;
  v_discount_id uuid;
  v_discount integer := 0;
  v_max_uses integer;
  v_taken integer;
  v_order_id uuid;
  v_session public.live_sessions%rowtype;
  v_booking public.bookings%rowtype;
begin
  if p_kind = 'course' then
    select price_cents, title into v_subtotal, v_description
      from public.courses where id = p_item_id and published;
    if not found then raise exception 'ITEM_NOT_FOUND'; end if;
    if exists (
      select 1 from public.enrolments
      where user_id = p_user_id and course_id = p_item_id and status in ('active', 'completed')
    ) then
      raise exception 'ALREADY_OWNED';
    end if;
  elsif p_kind = 'live_session' then
    select * into v_session from public.live_sessions where id = p_item_id and published;
    if not found then raise exception 'ITEM_NOT_FOUND'; end if;
    if v_session.starts_at + make_interval(mins => v_session.duration_minutes) < now() then
      raise exception 'SESSION_ENDED';
    end if;
    if exists (
      select 1 from public.live_registrations where user_id = p_user_id and session_id = p_item_id
    ) then
      raise exception 'ALREADY_OWNED';
    end if;
    if v_session.capacity is not null and (
      select count(*) from public.live_registrations where session_id = p_item_id
    ) >= v_session.capacity then
      raise exception 'SESSION_FULL';
    end if;
    v_subtotal := v_session.price_cents;
    v_description := v_session.title;
  else
    select * into v_booking from public.bookings where id = p_item_id and user_id = p_user_id;
    if not found then raise exception 'ITEM_NOT_FOUND'; end if;
    if v_booking.deposit_cents = 0 or v_booking.deposit_paid_at is not null
      or v_booking.status = 'cancelled' then
      raise exception 'NOTHING_TO_PAY';
    end if;
    v_subtotal := v_booking.deposit_cents;
    v_description := 'Consultation deposit, ' || to_char(v_booking.preferred_date, 'FMDD Mon YYYY');
  end if;

  if coalesce(trim(p_code), '') <> '' then
    select q.discount_code_id, q.discount_cents into v_discount_id, v_discount
      from public.quote_discount(p_code, p_kind, v_subtotal) q;
    -- Lock the code, then count every use already taken or held.
    select max_uses into v_max_uses from public.discount_codes where id = v_discount_id for update;
    if v_max_uses is not null then
      select count(*) into v_taken from public.orders
      where discount_code_id = v_discount_id
        and (status = 'paid' or (status = 'pending' and created_at > now() - interval '2 hours'));
      if v_taken >= v_max_uses then
        raise exception 'DISCOUNT_INVALID';
      end if;
    end if;
  end if;

  insert into public.orders (
    user_id, kind, course_id, live_session_id, booking_id, description,
    subtotal_cents, discount_cents, amount_cents, discount_code_id
  ) values (
    p_user_id, p_kind,
    case when p_kind = 'course' then p_item_id end,
    case when p_kind = 'live_session' then p_item_id end,
    case when p_kind = 'consultation' then p_item_id end,
    v_description, v_subtotal, v_discount, v_subtotal - v_discount, v_discount_id
  )
  returning id into v_order_id;
  return v_order_id;
end;
$$;
revoke execute on function public.create_order(uuid, public.order_kind, uuid, text) from public, anon, authenticated;
grant execute on function public.create_order(uuid, public.order_kind, uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- Live sessions: members may cancel only free seats. A paid seat stays theirs.
-- ---------------------------------------------------------------------------
drop policy "live_registrations: cancel own" on public.live_registrations;
create policy "live_registrations: cancel own free seat" on public.live_registrations
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.live_sessions s
      where s.id = live_registrations.session_id and s.price_cents = 0
    )
  );

-- ---------------------------------------------------------------------------
-- Chat: remember a hash of where a new conversation came from, so the server
-- can limit how many conversations one visitor starts.
-- ---------------------------------------------------------------------------
alter table public.chat_conversations add column origin_hash text;
create index chat_conversations_origin_idx on public.chat_conversations (origin_hash, created_at desc);
