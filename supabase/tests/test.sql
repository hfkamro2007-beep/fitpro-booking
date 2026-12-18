-- Automated checks for supabase/setup.sql (for developers; not needed to run the app).
-- Run on a LOCAL database prepared with local_auth_stub.sql (see that file). Never on Supabase:
-- it changes the demo data and creates test accounts. Every check prints PASS or stops with FAIL.
\set ON_ERROR_STOP 1
delete from auth.users where id::text like '10000000-%';
select public.seed_demo_data();

create or replace function pg_temp.login(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p::text, ''), false);
  if p is null then execute 'set role anon'; else execute 'set role authenticated'; end if;
end $$;
create or replace function pg_temp.ok(cond boolean, label text) returns text language plpgsql as $$
begin
  if cond is not true then raise exception 'FAIL: %', label; end if;
  return 'PASS: ' || label;
end $$;
-- expects the SQL to fail with a message containing err
create or replace function pg_temp.fails(sql text, err text, label text) returns text language plpgsql as $$
begin
  begin execute sql;
  exception when others then
    if position(err in sqlerrm) > 0 then return 'PASS: ' || label; end if;
    raise exception 'FAIL: % (got %)', label, sqlerrm;
  end;
  raise exception 'FAIL: % (no error)', label;
end $$;

-- ids of the demo accounts
\set manager   '''00000000-0000-4000-a000-000000000001'''
\set secretary '''00000000-0000-4000-a000-000000000002'''
\set ahmad     '''00000000-0000-4000-a000-000000000003'''
\set sara      '''00000000-0000-4000-a000-000000000004'''
\set omar      '''00000000-0000-4000-a000-000000000005'''

-- ---------- NFR-03: sign up needs consent; sign up creates a Client ----------
select pg_temp.fails($$insert into auth.users (id, email, raw_user_meta_data)
  values ('10000000-0000-4000-a000-000000000001', 'x@x.com', '{"full_name":"X","data_consent":false}')$$,
  'CONSENT_REQUIRED', 'NFR-03 sign up without consent is refused');
-- input validation (enforced by the database, not only by the screen)
select pg_temp.fails($$insert into auth.users (id, email, raw_user_meta_data) values ('10000000-0000-4000-a000-000000000009', 'bad email@x.com', '{"full_name":"Bad","phone":"0791111111","data_consent":true}')$$, 'INVALID_EMAIL', 'sign up: email with a space refused');
select pg_temp.fails($$insert into auth.users (id, email, raw_user_meta_data) values ('10000000-0000-4000-a000-000000000009', 'bad@xcom', '{"full_name":"Bad","phone":"0791111111","data_consent":true}')$$, 'INVALID_EMAIL', 'sign up: email without a dot in the domain refused');
select pg_temp.fails($$insert into auth.users (id, email, raw_user_meta_data) values ('10000000-0000-4000-a000-000000000009', 'bad@x.com', '{"full_name":"Bad","phone":"0761111111","data_consent":true}')$$, 'INVALID_PHONE', 'sign up: phone starting 076 refused');
select pg_temp.fails($$insert into auth.users (id, email, raw_user_meta_data) values ('10000000-0000-4000-a000-000000000009', 'bad@x.com', '{"full_name":"Bad","phone":"079111111","data_consent":true}')$$, 'INVALID_PHONE', 'sign up: 9-digit phone refused');
select pg_temp.fails($$insert into auth.users (id, email, raw_user_meta_data) values ('10000000-0000-4000-a000-000000000009', 'bad@x.com', '{"full_name":"Bad","data_consent":true}')$$, 'INVALID_PHONE', 'sign up: missing phone refused');
select pg_temp.fails($$insert into auth.users (id, email, raw_user_meta_data) values ('10000000-0000-4000-a000-000000000009', 'bad@x.com', '{"full_name":"B","phone":"0791111111","data_consent":true}')$$, 'INVALID_NAME', 'sign up: one-letter name refused');
select pg_temp.fails($$insert into auth.users (id, email, raw_user_meta_data) values ('10000000-0000-4000-a000-000000000009', 'bad@x.com', '{"full_name":"Sara 2","phone":"0791111111","data_consent":true}')$$, 'INVALID_NAME', 'sign up: name with a digit refused');
select pg_temp.ok((select count(*) from users where email like '%@fitpro-demo.com' and valid_full_name(full_name) and valid_email(email) and valid_phone(phone)) = 7, 'all 7 demo accounts pass the input rules');
insert into auth.users (id, email, raw_user_meta_data) values
  ('10000000-0000-4000-a000-000000000002', 'newclient@x.com', '{"full_name":"New Client","phone":"0791111111","data_consent":true}'),
  ('10000000-0000-4000-a000-000000000003', 'trainer2@x.com',  '{"full_name":"Second Trainer","phone":"0771111111","data_consent":true}'),
  ('10000000-0000-4000-a000-000000000004', 'arabic@x.com',    '{"full_name":"سارة أحمد","phone":"0781111111","data_consent":true}');
select pg_temp.ok(not exists (select 1 from users where id::text like '10000000-%'), 'no profile before the email is confirmed');
update auth.users set email_confirmed_at = now() where id::text like '10000000-%';
select pg_temp.ok((select count(*) from users where id::text like '10000000-%') = 3, 'confirming the email creates the profile');
update auth.users set email_confirmed_at = now() where id = '10000000-0000-4000-a000-000000000002';
select pg_temp.ok((select count(*) from users where id::text like '10000000-%') = 3, 'confirming again creates no second profile');
select pg_temp.ok((select role from users where email = 'newclient@x.com') = 'Client', 'sign up creates a Client');
select pg_temp.ok(exists (select 1 from users where full_name = 'سارة أحمد'), 'sign up: Arabic name with 078 phone accepted');
update users set role = 'Trainer' where email = 'trainer2@x.com';

-- the second trainer gets a session with the new client (not Ahmad's client)
insert into sessions (client_id, trainer_id, date_time, booked_by, status, time_id)
values ('10000000-0000-4000-a000-000000000002', '10000000-0000-4000-a000-000000000003', date_trunc('minute', now()) + interval '3 days', 'Client', 'Booked',
        booked_time('10000000-0000-4000-a000-000000000003', date_trunc('minute', now()) + interval '3 days'));
-- and a payment on that session (not Ahmad's)
insert into payments (session_id, amount, date, method, paid)
select id, 25, amman_today(), 'Cash', true from sessions where trainer_id = '10000000-0000-4000-a000-000000000003';

-- ---------- ERD: sessions.time_id is required and unique; payments has no client_id ----------
select pg_temp.fails($$insert into sessions (client_id, trainer_id, date_time, booked_by) values ('00000000-0000-4000-a000-000000000004', '00000000-0000-4000-a000-000000000003', now() + interval '6 days', 'Client')$$,
  'time_id', 'every session must point to a time (time_id NOT NULL)');
select pg_temp.fails($$insert into sessions (client_id, trainer_id, date_time, booked_by, time_id) select '00000000-0000-4000-a000-000000000005', trainer_id, date_time + interval '1 day', 'Client', time_id from sessions limit 1$$,
  'sessions_time_id_key', 'one time can be booked only once (time_id UNIQUE)');
select pg_temp.ok(not exists (select 1 from information_schema.columns where table_name = 'payments' and column_name = 'client_id'), 'payments has no client_id column');
select pg_temp.fails($$insert into payments (session_id, amount, date, method, paid) select session_id, 5, amman_today(), 'Cash', true from payments limit 1$$,
  'payments_session_id_key', 'a session has at most one payment (session_id UNIQUE)');
select pg_temp.ok((select count(*) from sessions where time_id is null) = 0, 'all sample sessions have a time_id');
insert into packages (client_id, total_sessions, remaining_sessions, purchase_date)
values ('10000000-0000-4000-a000-000000000002', 4, 4, amman_today());

-- ---------- anon sees nothing ----------
select pg_temp.login(null);
select pg_temp.fails('select * from users', 'permission denied', 'anon cannot read users');
reset role;

-- ---------- NFR-02: trainer sees only his own clients ----------
select pg_temp.login(:ahmad);
select pg_temp.ok((select count(*) from sessions where trainer_id <> :ahmad) = 0, 'NFR-02 trainer sees only his sessions');
select pg_temp.ok(not exists (select 1 from users where email = 'newclient@x.com'), 'NFR-02 trainer cannot see other trainer''s client');
select pg_temp.ok(exists (select 1 from users where id = :sara), 'trainer sees his client Sara');
select pg_temp.ok((select count(*) from packages) = 2, 'NFR-02 trainer sees only his clients'' packages');
select pg_temp.ok(not exists (select 1 from packages where client_id = '10000000-0000-4000-a000-000000000002'), 'NFR-02 no other packages');
select pg_temp.fails('update packages set remaining_sessions = 8', 'permission denied', 'trainer cannot edit packages directly');
reset role;
-- the second trainer cannot read Ahmad's sessions
select pg_temp.login('10000000-0000-4000-a000-000000000003');
select pg_temp.ok(not exists (select 1 from sessions where trainer_id = :ahmad), 'NFR-02 a trainer cannot read another trainer''s sessions');
select pg_temp.ok((select count(*) from sessions) = 1, 'NFR-02 the second trainer sees only his own session');
reset role;

-- ---------- Secretary Home: the secretary reads all sessions with client and trainer names ----------
create temp table all_sessions as select count(*) as n from sessions;
grant select on all_sessions to authenticated;
select pg_temp.login(:secretary);
select pg_temp.ok((select count(*) from sessions) = (select n from all_sessions), 'secretary reads all sessions (every trainer)');
select pg_temp.ok(exists (select 1 from sessions where trainer_id = '10000000-0000-4000-a000-000000000003'), 'secretary reads the second trainer''s session too');
select pg_temp.ok(not exists (select 1 from sessions s left join users c on c.id = s.client_id left join users t on t.id = s.trainer_id
                              where c.full_name is null or t.full_name is null), 'secretary reads the client and trainer name of every session');
reset role;

-- ---------- client sees only own data; cannot change role or write sessions ----------
select pg_temp.login(:sara);
select pg_temp.ok((select count(*) from sessions where client_id <> :sara) = 0, 'client sees only own sessions');
select pg_temp.ok((select count(*) from users where role = 'Client' and id <> :sara) = 0, 'client sees no other clients');
select pg_temp.ok((select remaining_sessions from packages) = 5, 'FR-05 Sara has 5 remaining');
update users set role = 'Manager' where id = :sara;
select pg_temp.fails($$insert into sessions (client_id, trainer_id, date_time, booked_by) values (auth.uid(), '00000000-0000-4000-a000-000000000003', now() + interval '5 days', 'Client')$$,
  'permission denied', 'client cannot insert sessions directly');
select pg_temp.fails($$insert into available_times (trainer_id, date, start_time, end_time) values (auth.uid(), amman_today() + 3, '10:00', '11:00')$$,
  'row-level security', 'FR-04 only trainers add times');
reset role;
select pg_temp.ok((select role from users where id = :sara) = 'Client', 'client cannot make himself Manager');

-- ---------- FR-18: a user corrects his own name and phone ----------
select pg_temp.login('10000000-0000-4000-a000-000000000002');
select pg_temp.ok((select full_name from update_my_profile('Nour Client', '0789999999')) = 'Nour Client', 'FR-18 user corrects his name');
select pg_temp.fails($$select update_my_profile('N', '0789999999')$$, 'INVALID_NAME', 'FR-18 one-letter name refused');
select pg_temp.fails($$select update_my_profile('  ', '0789999999')$$, 'INVALID_NAME', 'FR-18 empty name refused');
select pg_temp.fails($$select update_my_profile('Nour Client', '0761234567')$$, 'INVALID_PHONE', 'FR-18 phone starting 076 refused');
update users set data_consent = false, role = 'Manager', email = 'hacked@x.com' where id = auth.uid();
reset role;
select pg_temp.ok((select phone from users where id = '10000000-0000-4000-a000-000000000002') = '0789999999', 'FR-18 phone saved');
select pg_temp.ok((select role = 'Client' and data_consent and email = 'newclient@x.com' from users where id = '10000000-0000-4000-a000-000000000002'),
  'FR-18 role, email and data_consent unchanged (no direct update of own row)');
select pg_temp.ok((select count(*) from users where full_name = 'Nour Client') = 1, 'FR-18 only the caller''s row changed');
select pg_temp.fails($$set local role anon; select update_my_profile('Nour Client', '0789999999')$$, 'permission denied', 'FR-18 anon cannot call update_my_profile');
update users set full_name = 'New Client', phone = '0791111111' where id = '10000000-0000-4000-a000-000000000002';

-- ---------- FR-21: the manager reads every session with its payment ----------
select pg_temp.login(:manager);
select pg_temp.ok((select count(*) from sessions) = (select n from all_sessions), 'FR-21 manager reads all sessions');
select pg_temp.ok(exists (select 1 from sessions s join payments p on p.session_id = s.id where s.trainer_id = '10000000-0000-4000-a000-000000000003'),
  'FR-21 manager reads payments of every trainer''s sessions');
reset role;

-- ---------- FR-01/02/03: booking ----------
select pg_temp.login(:sara);
select pg_temp.ok((select count(*) from available_times where trainer_id = :ahmad and not is_booked) = 2, 'FR-01 Sunday shows 4 PM and 6 PM only (5 PM is_booked)');
select pg_temp.ok((select is_booked from available_times where trainer_id = :ahmad and date > amman_today() and start_time = '17:00'), 'sample: 5 PM kept with is_booked = true');
select id as slot4 from available_times where trainer_id = :ahmad and start_time = '16:00' and not is_booked \gset
select pg_temp.ok((select status from book_session(:'slot4')) = 'Booked', 'FR-02 Sara books 4 PM');
select pg_temp.ok((select is_booked from available_times where id = :'slot4'), 'FR-03 4 PM is now is_booked = true (row kept, not deleted)');
select pg_temp.ok((select time_id from sessions where status = 'Booked' and booked_at > now() - interval '1 minute') = :'slot4', 'the new session points to that time (time_id)');
select pg_temp.fails(format('select book_session(%L)', :'slot4'), 'NOT_AVAILABLE', 'booking an already booked time -> This time is not available');
select pg_temp.fails($$select book_session('7e7e3379-0000-4000-a000-000000000000')$$, 'NOT_AVAILABLE', 'booking a time that does not exist -> This time is not available');
reset role;

-- ---------- FR-12: secretary books for a client ----------
select pg_temp.login(:secretary);
select pg_temp.ok((select booked_by from book_session((select id from available_times where trainer_id = :ahmad and start_time = '18:00' and not is_booked), :omar)) = 'Secretary', 'FR-12 secretary books 6 PM for Omar');
select pg_temp.fails($$select book_session(gen_random_uuid(), '00000000-0000-4000-a000-000000000003')$$, 'CLIENT_REQUIRED', 'secretary must choose a Client');
reset role;
select pg_temp.login(:ahmad);
select pg_temp.fails($$select book_session(gen_random_uuid())$$, 'NOT_ALLOWED', 'trainer cannot book');

-- ---------- FR-04: trainer adds/removes times ----------
insert into available_times (trainer_id, date, start_time, end_time) values (:ahmad, amman_today() + 3, '10:00', '11:00');
select pg_temp.fails($$insert into available_times (trainer_id, date, start_time, end_time) values (auth.uid(), amman_today() + 3, '10:30', '11:30')$$, 'TIME_OVERLAP', 'FR-04 overlapping time refused');
select pg_temp.fails($$insert into available_times (trainer_id, date, start_time, end_time) values (auth.uid(), amman_today() - 1, '10:00', '11:00')$$, 'TIME_IN_PAST', 'FR-04 past time refused');
select pg_temp.fails($$insert into available_times (trainer_id, date, start_time, end_time) values ('10000000-0000-4000-a000-000000000003', amman_today() + 20, '06:00', '07:00')$$, 'row-level security', 'trainer cannot add times for another trainer');
delete from available_times where date = amman_today() + 3 and start_time = '10:00';
select pg_temp.ok(not exists (select 1 from available_times where trainer_id = :ahmad and date = amman_today() + 3 and start_time = '10:00'), 'FR-04 trainer removes a time');
select pg_temp.fails($$insert into available_times (trainer_id, date, start_time, end_time, is_booked) values (auth.uid(), amman_today() + 4, '10:00', '11:00', true)$$, 'row-level security', 'trainer cannot add a time as already booked');
delete from available_times where id = :'slot4';
select pg_temp.ok(exists (select 1 from available_times where id = :'slot4'), 'trainer cannot remove a booked time');
select pg_temp.fails(format('update available_times set is_booked = false where id = %L', :'slot4'), 'permission denied', 'nobody can set is_booked by hand');

-- ---------- FSM: Booked -> Ended (FR-06), final states ----------
select pg_temp.fails($$select end_session((select id from sessions where status = 'Booked' and date_time > now() order by date_time limit 1))$$, 'NOT_STARTED', 'cannot end before start time');
select pg_temp.ok((end_session((select id from sessions where status = 'Booked' and date_time <= now()))->>'remaining_sessions')::int = 4, 'FR-06 end session: Sara 5 -> 4');
select pg_temp.fails($$select end_session((select id from sessions where status = 'Ended' and package_id is not null order by date_time desc limit 1))$$, 'FINAL_STATE', 'Ended is final (cannot end again)');
reset role;
-- a session from YESTERDAY that the trainer forgot to end (still Booked)
insert into sessions (client_id, trainer_id, date_time, booked_by, booked_at, status, time_id)
select :sara, :ahmad, ts, 'Client', ts - interval '3 days', 'Booked', booked_time(:ahmad, ts)
from (select ((amman_today() - 1) + time '10:00') at time zone 'Asia/Amman' as ts) x;
select pg_temp.login(:ahmad);
-- the query of the Trainer home "Past sessions not ended yet"
select pg_temp.ok((select count(*) from sessions where trainer_id = :ahmad and status = 'Booked'
  and date_time < (amman_today()::timestamp at time zone 'Asia/Amman')) = 1, 'Trainer home lists the forgotten Booked session from yesterday (and no Ended ones)');
select pg_temp.ok((end_session((select id from sessions where status = 'Booked' and date_time < (amman_today()::timestamp at time zone 'Asia/Amman')))->>'remaining_sessions')::int = 3,
  'FR-06 trainer ends yesterday''s forgotten session: Sara 4 -> 3');
select pg_temp.ok((select count(*) from sessions where trainer_id = :ahmad and status = 'Booked'
  and date_time < (amman_today()::timestamp at time zone 'Asia/Amman')) = 0, 'after ending, it leaves the "not ended yet" list');
reset role;
select id as ahmad_session from sessions where trainer_id = :ahmad and status = 'Booked' limit 1 \gset
select pg_temp.login('10000000-0000-4000-a000-000000000003');
select pg_temp.fails(format('select end_session(%L)', :'ahmad_session'), 'NOT_ALLOWED', 'another trainer cannot end Ahmad''s session');
reset role;

-- ---------- FR-07 record payment ----------
select pg_temp.login(:ahmad);
select pg_temp.ok((select paid from record_payment(
  (select s.id from sessions s where s.status = 'Ended' and s.client_id = :omar and not exists (select 1 from payments p where p.session_id = s.id)),
  20, amman_today(), 'CliQ')), 'FR-07 trainer records a CliQ payment');
select pg_temp.fails($$select record_payment((select id from sessions where status = 'Booked' limit 1), 20, null, 'Cash')$$, 'NOT_ENDED', 'cannot pay a session that has not ended');
select pg_temp.fails($$select record_payment((select id from sessions where status = 'Ended' limit 1), 20, null, 'Visa')$$, 'BAD_METHOD', 'method must be Cash or CliQ');
select pg_temp.fails($$select record_payment((select session_id from payments where paid limit 1), 20, null, 'Cash')$$, 'ALREADY_PAID', 'cannot record a second payment for a session');
reset role;

-- ---------- FR-13 / FR-09: cancel with 24 h or more ----------
select pg_temp.login(:sara);
select pg_temp.ok((cancel_session((select id from sessions where status = 'Booked' and date_time > now() + interval '24 hours' order by date_time limit 1))->>'status') = 'Cancelled', 'FR-13 cancel >= 24h -> Cancelled');
select pg_temp.ok((select remaining_sessions from packages) = 3, 'Cancelled deducts nothing');
select pg_temp.fails($$select cancel_session((select id from sessions where status = 'Cancelled' limit 1))$$, 'FINAL_STATE', 'Cancelled is final');
select pg_temp.fails($$select cancel_session((select id from sessions where status = 'Ended' limit 1))$$, 'FINAL_STATE', 'cannot cancel an Ended session');
reset role;
select pg_temp.login(:ahmad);
select pg_temp.ok((select count(*) from notifications where type = 'Cancellation') = 1, 'FR-09 trainer notified of cancellation');
select pg_temp.ok((select is_booked from available_times where id = :'slot4'), 'old time row stays is_booked = true');
select pg_temp.ok((select status from sessions where time_id = :'slot4') = 'Cancelled', 'old time row stays linked to the cancelled session');
select id as slot4b from available_times a where trainer_id = :ahmad and not is_booked
  and (date, start_time, end_time) = (select date, start_time, end_time from available_times where id = :'slot4') \gset
select pg_temp.ok(:'slot4b' <> :'slot4', 'cancel adds a NEW free time with the same trainer, date, start and end');
select pg_temp.fails(format('insert into available_times (trainer_id, date, start_time, end_time) select trainer_id, date, %L, %L from available_times where id = %L', '16:30', '17:00', :'slot4'), 'TIME_OVERLAP', 'the re-offered time still blocks overlapping times');
reset role;
select pg_temp.login('10000000-0000-4000-a000-000000000002');
select pg_temp.ok((select status from book_session(:'slot4b')) = 'Booked', 'another client books the freed 4 PM time');
reset role;
select pg_temp.login(:ahmad);
select pg_temp.fails(format('insert into available_times (trainer_id, date, start_time, end_time) select trainer_id, date, %L, %L from available_times where id = %L', '17:30', '18:00', :'slot4'), 'TIME_OVERLAP', 'cannot add a time over the still-booked 5 PM session');
-- trainer adds a slot 3 hours from now for the late-cancel tests
insert into available_times (trainer_id, date, start_time, end_time)
select :ahmad, (t)::date, (t)::time, (t + interval '1 hour')::time
from (select date_trunc('hour', now() at time zone 'Asia/Amman') + interval '3 hours' as t) x
where (t)::time < time '23:00';
reset role;

-- ---------- FR-14: late cancel without package -> unpaid payment ----------
select pg_temp.login(:secretary);
select book_session((select id from available_times where trainer_id = :ahmad and not is_booked and date >= amman_today() order by date, start_time limit 1), :omar);
reset role;
select pg_temp.login(:omar);
select pg_temp.ok((cancel_session((select id from sessions where status = 'Booked' and date_time < now() + interval '24 hours' limit 1))->>'status') = 'Late Cancelled', 'FR-14 cancel < 24h -> Late Cancelled');
select pg_temp.ok(exists (select 1 from payments where paid = false and amount = 12 and method is null), 'FR-14 no package -> unpaid 12 JOD payment (session price)');
select pg_temp.ok(session_price() = 12, 'session price is 12 JOD');
-- payments are linked to the client only through the session
select pg_temp.ok((select count(*) from payments) = 3, 'client sees his own payments through his sessions (2 paid + 1 unpaid)');
select pg_temp.ok(not exists (select 1 from payments where amount = 25), 'client does not see another client''s payment');
reset role;
select pg_temp.login(:ahmad);
select pg_temp.ok(not exists (select 1 from payments where amount = 25), 'NFR-02 trainer does not see payments of another trainer''s session');
select pg_temp.ok((select count(*) from payments) = 3, 'trainer sees the payments of his own sessions');
reset role;
select pg_temp.login(:manager);
select pg_temp.ok((select count(*) from payments) = 4, 'manager sees all payments');
select pg_temp.ok((select c.full_name from payments p join sessions s on s.id = p.session_id join users c on c.id = s.client_id where p.amount = 25) = 'New Client', 'manager finds the client through the session');
reset role;

-- ---------- buy a package ----------
select pg_temp.login(:manager);
select pg_temp.fails('select buy_package(8)', 'NOT_ALLOWED', 'buy_package refused for the Manager');
reset role;
select pg_temp.login(:secretary);
select pg_temp.fails('select buy_package(8)', 'NOT_ALLOWED', 'buy_package refused for the Secretary');
reset role;
select pg_temp.login(:ahmad);
select pg_temp.fails('select buy_package(4)', 'NOT_ALLOWED', 'buy_package refused for a Trainer');
reset role;
select pg_temp.login(:omar);   -- Omar only has an expired package
select pg_temp.fails('select buy_package(5)', 'BAD_PACKAGE', 'buy_package: only 4 or 8 sessions');
select pg_temp.ok((select total_sessions = 8 and remaining_sessions = 8 and active
                          and purchase_date = amman_today()
                          and expiry_date = (amman_today() + interval '2 months')::date
                   from buy_package(8)), 'Omar (expired package) buys 8: 8/8, bought today, expires in 2 months (FR-15)');
select pg_temp.fails('select buy_package(4)', 'HAS_PACKAGE', 'buy_package refused a second time while a usable package exists');
select pg_temp.ok((select count(*) from payments) = 3, 'buying a package records no payment');
select pg_temp.fails('insert into packages (client_id, total_sessions, remaining_sessions, purchase_date) values (auth.uid(), 8, 8, amman_today())', 'permission denied', 'a client cannot insert a package directly');
reset role;

-- ---------- FR-14 with package: Sara late-cancels -> package - 1 ----------
select pg_temp.login(:ahmad);
insert into available_times (trainer_id, date, start_time, end_time)
select :ahmad, (t)::date, (t)::time, (t + interval '30 minutes')::time
from (select date_trunc('hour', now() at time zone 'Asia/Amman') + interval '2 hours' as t) x;
reset role;
select pg_temp.login(:sara);
select book_session((select id from available_times where trainer_id = :ahmad and not is_booked and date >= amman_today() order by date, start_time limit 1));
reset role;
select public.run_scheduled_jobs();
select pg_temp.ok(not exists (select 1 from notifications where type = 'Reminder 24h' and session_id = (select id from sessions where status='Booked' and client_id = :sara order by booked_at desc limit 1)),
  'FR-11 no 24h reminder when booked less than 24h before');
select pg_temp.login(:sara);
select pg_temp.ok((cancel_session((select id from sessions where status = 'Booked' order by booked_at desc limit 1))->>'status') = 'Late Cancelled', 'FR-14 Sara late cancel');
select pg_temp.ok((select remaining_sessions from packages) = 2, 'FR-14 with package -> 3 -> 2');
reset role;

-- ---------- FR-10 / FR-11 reminders ----------
insert into sessions (client_id, trainer_id, date_time, booked_by, booked_at, status, time_id)
select :sara, :ahmad, ts, 'Client', b, 'Booked', booked_time(:ahmad, ts)
from (values (date_trunc('minute', now()) + interval '30 minutes', now() - interval '3 days'),
             (date_trunc('minute', now()) + interval '20 hours',   now() - interval '3 days'),
             (date_trunc('minute', now()) + interval '22 hours',   now() - interval '1 hour')) v(ts, b);
select public.run_scheduled_jobs();
select public.run_scheduled_jobs();  -- running twice must not duplicate
select pg_temp.ok((select count(*) from notifications where type = 'Reminder 1h' and user_id = :sara) = 1, 'FR-10 one 1-hour reminder');
select pg_temp.ok((select count(*) from notifications where type = 'Reminder 24h' and user_id = :sara) = 1, 'FR-11 24h reminder only when booked > 24h before');

-- ---------- FR-15: package expiry ----------
update packages set purchase_date = amman_today() - interval '2 months' where client_id = :sara;
select public.run_scheduled_jobs();
select pg_temp.ok(not (select active from packages where client_id = :sara), 'FR-15 package ends 2 months after purchase');
select pg_temp.ok(public.usable_package(:sara) is null, 'FR-15 expired package is not used');
select pg_temp.login(:sara);
select pg_temp.ok((select remaining_sessions from buy_package(4)) = 4, 'Sara (package now expired) can buy a new 4-session package');
reset role;
select pg_temp.login('10000000-0000-4000-a000-000000000004');   -- a client with no package at all
select pg_temp.ok((select total_sessions from buy_package(4)) = 4, 'a client with no package can buy one');
reset role;
update packages set remaining_sessions = 0 where client_id = '10000000-0000-4000-a000-000000000004';
select pg_temp.login('10000000-0000-4000-a000-000000000004');
select pg_temp.ok((select total_sessions from buy_package(8)) = 8, 'a client whose package is used up (0 left) can buy a new one');
reset role;

-- ---------- Manager ----------
select pg_temp.login(:manager);
update users set role = 'Secretary' where email = 'newclient@x.com';
select pg_temp.ok((select count(*) from sessions) >= 10, 'manager sees all sessions');
reset role;
select pg_temp.ok((select role from users where email = 'newclient@x.com') = 'Secretary', 'manager can change roles');
select pg_temp.fails($$update users set phone = '12345' where email = 'newclient@x.com'$$, 'INVALID_PHONE', 'saving an invalid phone later is refused too');
-- a user made before the rules existed (invalid phone) can still get a new role
alter table users disable trigger users_check_fields;
update users set phone = '123' where email = 'arabic@x.com';
alter table users enable trigger users_check_fields;
update users set role = 'Trainer' where email = 'arabic@x.com';
select pg_temp.ok((select role from users where email = 'arabic@x.com') = 'Trainer', 'role change still works for an older account with an invalid phone');

-- ---------- FR-08 query used by the Sessions without payment screen ----------
select pg_temp.ok((select count(*) from sessions s where s.status = 'Ended' and s.package_id is null
  and not exists (select 1 from payments p where p.session_id = s.id)) = 0, 'FR-08 query (all Omar''s ended sessions now paid)');

-- clean up the extra test accounts and restore the demo
delete from auth.users where id::text like '10000000-%';
select public.seed_demo_data();
select 'ALL TESTS PASSED' as result;
