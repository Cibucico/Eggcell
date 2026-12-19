-- Tests for the members-only hardening (20261219000001_members_only_hardening.sql).
-- Runs after 02_toolkit_verification_chat.sql on the same database:
-- 1111 admin, 2222 approved member, 3333 rejected member, 4444 editor.
\set ON_ERROR_STOP on

create or replace function pg_temp.expect(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAILED: %', label; end if;
  raise notice 'ok: %', label;
end $$;

create or replace function pg_temp.fails(stmt text, label text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    raise notice 'ok: % (%)', label, sqlerrm;
    return;
  end;
  raise exception 'FAILED (statement succeeded): %', label;
end $$;

reset role;
-- A free session in the future that anyone may join.
update public.live_sessions set price_cents = 0, capacity = null, starts_at = now() + interval '5 days', published = true
  where slug = (select slug from public.live_sessions where price_cents = 0 order by slug limit 1);
select set_config('test.free_session',
  (select id::text from public.live_sessions where price_cents = 0 and published and starts_at > now() order by slug limit 1), false);

-- ---- switched off (the default): forms stay public -----------------------------
delete from private.settings where key = 'members_only';
set role anon;
select set_config('request.jwt.claim.sub', '', false);
insert into public.enquiries (name, email, message, consent) values ('Visitor', 'v@example.test', 'Hello', true);
select pg_temp.expect(true, 'with the setting off, visitors can still send an enquiry');
insert into public.investor_leads (name, email, consent) values ('Investor', 'i@example.test', true);
select pg_temp.expect(true, 'with the setting off, visitors can still register investor interest');

-- ---- switched on -----------------------------------------------------------------
reset role;
insert into private.settings (key, value) values ('members_only', 'true')
  on conflict (key) do update set value = excluded.value;

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.fails($$insert into public.enquiries (name, email, message, consent) values ('Bot', 'b@example.test', 'Spam', true)$$,
  'members-only: visitors cannot send enquiries directly');
select pg_temp.fails($$insert into public.bookings (name, email, preferred_date, preferred_time, consent) values ('Bot', 'b@example.test', current_date + 3, '10:00', true)$$,
  'members-only: visitors cannot request consultations directly');
select pg_temp.fails($$insert into public.investor_leads (name, email, consent) values ('Bot', 'b@example.test', true)$$,
  'members-only: visitors cannot register investor interest directly');
select pg_temp.fails($$select * from private.settings$$, 'visitors cannot read site settings');
select pg_temp.fails($$select * from public.chat_conversations$$, 'visitors have no rights on chat tables at all');

set role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', false);
select pg_temp.fails($$insert into public.enquiries (user_id, name, email, message, consent) values (auth.uid(), 'Rejected', 'r@example.test', 'Hello', true)$$,
  'members-only: a member who is not approved cannot send enquiries');
select pg_temp.fails($$select public.register_for_live_session(current_setting('test.free_session')::uuid)$$,
  'members-only: a member who is not approved cannot take a seat');
select pg_temp.fails($$update private.settings set value = 'false' where key = 'members_only'$$, 'members cannot switch the setting off');
select pg_temp.fails($$delete from public.chat_conversations$$, 'members cannot delete chat conversations');

select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', false);
insert into public.enquiries (user_id, name, email, message, consent) values (auth.uid(), 'Approved', 'a@example.test', 'Hello', true);
select pg_temp.expect(true, 'members-only: an approved member sends an enquiry');
insert into public.bookings (user_id, name, email, preferred_date, preferred_time, consent) values (auth.uid(), 'Approved', 'a@example.test', current_date + 3, '10:00', true);
select pg_temp.expect(true, 'members-only: an approved member requests a consultation');
select public.register_for_live_session(current_setting('test.free_session')::uuid);
select pg_temp.expect((select count(*) = 1 from public.live_registrations where user_id = auth.uid() and session_id = current_setting('test.free_session')::uuid),
  'members-only: an approved member takes a seat');

select set_config('request.jwt.claim.sub', '44444444-4444-4444-8444-444444444444', false);
insert into public.investor_leads (name, email, consent) values ('Editor', 'e@example.test', true);
select pg_temp.expect(true, 'members-only: staff count as approved');

select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', false);
select pg_temp.expect((select count(*) >= 1 from public.chat_conversations), 'admin still reads chats');
update public.chat_conversations set status = 'closed' where token_hash = 'hash-1';
select pg_temp.expect((select status = 'closed' from public.chat_conversations where token_hash = 'hash-1'), 'admin still updates chats');

reset role;
delete from private.settings where key = 'members_only';

\echo ALL MEMBERS-ONLY HARDENING TESTS PASSED
