-- =====================================================================
-- FitPro Booking System - database setup (Supabase)
--
-- HOW TO USE: Supabase dashboard -> SQL Editor -> New query ->
-- paste this whole file -> Run.
-- It is safe to run again: it keeps the tables and resets the demo data
-- (sample times are always placed on the NEXT Sunday after the day you run it).
-- If you already ran an older version of this file, running this one
-- upgrades the tables to the final ERD (see "UPGRADE" below).
--
-- Contents
--   1. Tables (DFD data stores): users, available_times, sessions,
--      packages, payments + notifications + app_settings
--   2. Helper functions
--   3. Sign up (NFR-03 consent, every new account is a Client)
--   4. Booking, ending, cancelling, payments (FSM + flowchart)
--   5. Reminders and package expiry (FR-10, FR-11, FR-15)
--   6. Security rules: Row Level Security (NFR-02)
--   7. Demo data and test accounts
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- =====================================================================
-- 1. TABLES
-- =====================================================================

-- The price of one session in JOD (used by FR-14 when a client without a
-- package cancels late, and as the default amount in Record payment).
-- 12 JOD comes from the manager interview (Lab 03).
-- To change it: Table Editor -> app_settings (re-running this file sets it back to 12).
create table if not exists public.app_settings (
  id int primary key default 1 check (id = 1),
  session_price_jod numeric(10,2) not null default 12 check (session_price_jod >= 0)
);
alter table public.app_settings alter column session_price_jod set default 12;
insert into public.app_settings (id, session_price_jod) values (1, 12)
on conflict (id) do update set session_price_jod = 12;

-- DFD store: Users
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  role text not null default 'Client'
    check (role in ('Client', 'Trainer', 'Secretary', 'Manager')),
  data_consent boolean not null default false  -- NFR-03
);

-- DFD store: Available Times (FR-01, FR-03, FR-04)
-- FR-03: a booked time is kept with is_booked = true (not deleted).
create table if not exists public.available_times (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references public.users(id) on delete cascade,
  date date not null,
  start_time time not null,
  end_time time not null,
  is_booked boolean not null default false,
  check (end_time > start_time)
);

-- DFD store: Packages (FR-05, FR-06, FR-14, FR-15)
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.users(id) on delete cascade,
  total_sessions int not null check (total_sessions > 0),
  remaining_sessions int not null check (remaining_sessions >= 0),
  purchase_date date not null,
  -- FR-15: expiry date = purchase date + 2 months (calculated by the database)
  expiry_date date generated always as ((purchase_date + interval '2 months')::date) stored,
  active boolean not null default true,
  check (remaining_sessions <= total_sessions)
);

-- DFD store: Sessions. status follows the FSM exactly.
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.users(id) on delete cascade,
  trainer_id uuid not null references public.users(id) on delete cascade,
  date_time timestamptz not null,
  booked_by text not null check (booked_by in ('Client', 'Secretary')),
  booked_at timestamptz not null default now(),
  status text not null default 'Booked'
    check (status in ('Booked', 'Ended', 'Cancelled', 'Late Cancelled')),
  -- Which package paid for this session (FR-06 / FR-14), so FR-08 can skip
  -- sessions already covered by a package.
  package_id uuid references public.packages(id) on delete set null,
  -- The exact available time this session booked. UNIQUE: one time can be
  -- booked only once ("booked in" 1 : 0..1 in the ERD).
  time_id uuid constraint sessions_time_id_key unique
    constraint sessions_time_id_fkey references public.available_times(id)
);

-- Step 6 of the booking flowchart: the database itself refuses a second
-- active session for the same trainer at the same time (no double booking).
create unique index if not exists sessions_no_double_booking
  on public.sessions (trainer_id, date_time)
  where status in ('Booked', 'Ended');

-- DFD store: Payments (FR-07, FR-08, FR-14)
-- The client is found through the session: payments.session_id -> sessions.client_id
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  -- UNIQUE: a session has zero or one payment ("has" 1 : 0..1 in the ERD)
  session_id uuid not null constraint payments_session_id_key unique
    references public.sessions(id) on delete cascade,
  amount numeric(10,2) not null check (amount >= 0),   -- JOD
  date date not null,
  method text check (method in ('Cash', 'CliQ')),
  paid boolean not null default true,
  check (paid = false or method is not null)            -- a paid payment needs a method
);

-- Added during implementation for FR-09, FR-10, FR-11 (the DFD has no
-- data store for notifications). Shown in the in-app Notifications screen.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  session_id uuid not null references public.sessions(id) on delete cascade,
  type text not null check (type in ('Cancellation', 'Reminder 24h', 'Reminder 1h')),
  created_at timestamptz not null default now(),
  unique (user_id, session_id, type)
);

-- ---------------------------------------------------------------------
-- UPGRADE: brings a database made by the first version of this file to
-- the final ERD. On a new database these lines change nothing.
-- ---------------------------------------------------------------------
alter table public.available_times add column if not exists is_booked boolean not null default false;
alter table public.available_times drop constraint if exists available_times_trainer_id_date_start_time_key;
alter table public.sessions add column if not exists time_id uuid;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'sessions_time_id_key') then
    alter table public.sessions add constraint sessions_time_id_key unique (time_id);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'sessions_time_id_fkey') then
    alter table public.sessions add constraint sessions_time_id_fkey
      foreign key (time_id) references public.available_times(id);
  end if;
end $$;
drop policy if exists payments_read on public.payments;   -- it used payments.client_id
alter table public.payments drop column if exists client_id;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'payments_session_id_key') then
    alter table public.payments add constraint payments_session_id_key unique (session_id);
  end if;
end $$;

-- =====================================================================
-- 2. HELPER FUNCTIONS
-- =====================================================================

-- Today's date in Amman.
create or replace function public.amman_today() returns date
language sql stable as $$ select (now() at time zone 'Asia/Amman')::date $$;

-- Role of the logged-in user (reads the table without RLS, so the
-- security rules below can use it without looping).
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.users where id = auth.uid()
$$;

create or replace function public.session_price() returns numeric
language sql stable security definer set search_path = public as $$
  select session_price_jod from public.app_settings where id = 1
$$;

-- The package a session is taken from: active, not expired, sessions left.
create or replace function public.usable_package(p_client uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.packages
  where client_id = p_client and active
    and expiry_date > public.amman_today()      -- FR-15
    and remaining_sessions > 0
  order by expiry_date
  limit 1
$$;

-- =====================================================================
-- 3. SIGN UP: creates a row in users. NFR-03: refused without consent.
--    Every new account is a Client; only the Manager changes roles.
--    Input rules (the same rules are checked on the Sign up screen):
--      email     name@domain.tld: one @, a dot in the domain, no spaces
--      phone     Jordanian mobile: 10 digits starting with 077, 078 or 079
--      full name at least 2 letters; Arabic or English letters and spaces only
--    (The password rule is checked by Supabase Auth, see README Step 3:
--     the database only ever receives the password already encrypted.)
-- =====================================================================
create or replace function public.valid_email(p text) returns boolean
language sql immutable as $$
  select coalesce(p ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$', false)
$$;

create or replace function public.valid_phone(p text) returns boolean
language sql immutable as $$
  select coalesce(p ~ '^07[789][0-9]{7}$', false)
$$;

create or replace function public.valid_full_name(p text) returns boolean
language sql immutable as $$
  select coalesce(p ~ '^[A-Za-z\u0621-\u063A\u0641-\u064A ]+$'
                  and length(replace(p, ' ', '')) >= 2, false)
$$;

-- Raises the error code of the first invalid field.
create or replace function public.check_user_fields(p_full_name text, p_email text, p_phone text)
returns void language plpgsql immutable as $$
begin
  if not public.valid_full_name(p_full_name) then raise exception 'INVALID_NAME'; end if;
  if not public.valid_email(p_email) then raise exception 'INVALID_EMAIL'; end if;
  if not public.valid_phone(p_phone) then raise exception 'INVALID_PHONE'; end if;
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_name  text := trim(new.raw_user_meta_data ->> 'full_name');
  v_phone text := trim(new.raw_user_meta_data ->> 'phone');
begin
  if coalesce((new.raw_user_meta_data ->> 'data_consent')::boolean, false) is not true then
    raise exception 'CONSENT_REQUIRED';   -- NFR-03
  end if;
  perform public.check_user_fields(v_name, new.email, v_phone);
  -- With "Confirm email" on, the profile is made only after the email is
  -- confirmed (see handle_user_confirmed), so unconfirmed sign ups never
  -- appear in the Users screen or the client lists.
  if new.email_confirmed_at is not null then
    insert into public.users (id, full_name, email, phone, role, data_consent)
    values (new.id, v_name, new.email, v_phone, 'Client', true)
    on conflict (id) do nothing;
  end if;
  return new;
end $$;

-- Creates the Client profile when the user confirms the email.
create or replace function public.handle_user_confirmed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.email_confirmed_at is null and new.email_confirmed_at is not null then
    insert into public.users (id, full_name, email, phone, role, data_consent)
    values (new.id, trim(new.raw_user_meta_data ->> 'full_name'), new.email,
            trim(new.raw_user_meta_data ->> 'phone'), 'Client', true)
    on conflict (id) do nothing;
  end if;
  return new;
end $$;

-- The same rules whenever a user's name, email or phone is saved later.
-- (Rows made before these rules existed are only checked when one of
-- those three fields changes, so changing a role always works.)
create or replace function public.check_users_row() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT'
     or new.full_name is distinct from old.full_name
     or new.email is distinct from old.email
     or new.phone is distinct from old.phone then
    perform public.check_user_fields(new.full_name, new.email, new.phone);
  end if;
  return new;
end $$;

drop trigger if exists users_check_fields on public.users;
create trigger users_check_fields
  before insert or update on public.users
  for each row execute function public.check_users_row();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row execute function public.handle_user_confirmed();

-- =====================================================================
-- 4. BOOKING, ENDING, CANCELLING, PAYMENTS
--    All state changes go through these functions, so the FSM rules
--    cannot be skipped from the screens.
-- =====================================================================

-- FR-04: a trainer may only add future, non-overlapping times.
-- A time whose session was Cancelled / Late Cancelled stays is_booked = true
-- and stays linked to that session (time_id is unique), so it does not block
-- a NEW free time at the same hour (made by cancel_session or the trainer).
create or replace function public.check_available_time() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_start timestamptz := (new.date + new.start_time) at time zone 'Asia/Amman';
  v_end   timestamptz := (new.date + new.end_time) at time zone 'Asia/Amman';
begin
  if new.is_booked then
    return new;   -- only the system creates booked rows (sample data / upgrade)
  end if;
  if v_start <= now() then
    raise exception 'TIME_IN_PAST';
  end if;
  if exists (select 1 from public.available_times a
             where a.trainer_id = new.trainer_id and a.date = new.date
               and a.start_time < new.end_time and a.end_time > new.start_time
               and (not a.is_booked
                    or exists (select 1 from public.sessions s
                               where s.time_id = a.id and s.status in ('Booked', 'Ended')))) then
    raise exception 'TIME_OVERLAP';
  end if;
  if exists (select 1 from public.sessions s
             where s.trainer_id = new.trainer_id and s.status = 'Booked'
               and s.date_time >= v_start and s.date_time < v_end) then
    raise exception 'TIME_ALREADY_BOOKED';
  end if;
  return new;
end $$;

drop trigger if exists available_times_check on public.available_times;
create trigger available_times_check
  before insert on public.available_times
  for each row execute function public.check_available_time();

-- FR-02 (client books) and FR-12 (secretary books for a client).
-- Flowchart steps 6 and 7: check again that the time is still free,
-- mark it as booked (FR-03: is_booked = true) and create the session as Booked.
create or replace function public.book_session(p_available_time_id uuid, p_client_id uuid default null)
returns public.sessions
language plpgsql security definer set search_path = public as $$
declare
  v_role text := public.my_role();
  v_client uuid;
  v_booked_by text;
  v_slot public.available_times;
  v_start timestamptz;
  v_session public.sessions;
begin
  if v_role = 'Client' then
    v_client := auth.uid();
    v_booked_by := 'Client';
  elsif v_role = 'Secretary' then
    if not exists (select 1 from public.users where id = p_client_id and role = 'Client') then
      raise exception 'CLIENT_REQUIRED';
    end if;
    v_client := p_client_id;
    v_booked_by := 'Secretary';
  else
    raise exception 'NOT_ALLOWED';
  end if;

  -- Step 6: "only if still free" is checked in the same statement that
  -- books it. If two people press Book at the same moment, the second one
  -- waits for the first, then finds is_booked = true and gets nothing.
  update public.available_times set is_booked = true
  where id = p_available_time_id and is_booked = false
  returning * into v_slot;
  if not found then
    raise exception 'NOT_AVAILABLE';     -- "This time is not available"
  end if;

  v_start := (v_slot.date + v_slot.start_time) at time zone 'Asia/Amman';
  if v_start <= now() then
    raise exception 'NOT_AVAILABLE';     -- (the update above is undone)
  end if;

  -- Step 7: create the session as Booked, linked to its time (time_id).
  -- Second guards: sessions.time_id is UNIQUE, and a trainer cannot have
  -- two active sessions at the same moment.
  begin
    insert into public.sessions (client_id, trainer_id, date_time, booked_by, booked_at, status, time_id)
    values (v_client, v_slot.trainer_id, v_start, v_booked_by, now(), 'Booked', v_slot.id)
    returning * into v_session;
  exception when unique_violation then
    raise exception 'NOT_AVAILABLE';
  end;

  return v_session;
end $$;

-- FSM: Booked -> Ended. Only the session's own trainer, only from the
-- start time onward. FR-06: with a package, remaining sessions - 1.
create or replace function public.end_session(p_session_id uuid)
returns json
language plpgsql security definer set search_path = public as $$
declare
  v_s public.sessions;
  v_pkg uuid;
  v_remaining int;
begin
  select * into v_s from public.sessions where id = p_session_id for update;
  if not found or v_s.trainer_id <> auth.uid() then
    raise exception 'NOT_ALLOWED';
  end if;
  if v_s.status <> 'Booked' then
    raise exception 'FINAL_STATE';       -- Ended / Cancelled / Late Cancelled are final
  end if;
  if now() < v_s.date_time then
    raise exception 'NOT_STARTED';
  end if;

  v_pkg := public.usable_package(v_s.client_id);
  if v_pkg is not null then
    update public.packages set remaining_sessions = remaining_sessions - 1
    where id = v_pkg returning remaining_sessions into v_remaining;   -- FR-06
  end if;

  update public.sessions set status = 'Ended', package_id = v_pkg where id = p_session_id;

  return json_build_object('status', 'Ended',
                           'package_used', v_pkg is not null,
                           'remaining_sessions', v_remaining);
end $$;

-- FR-13: the client cancels a Booked session.
--   24 hours or more left -> Cancelled (nothing deducted)
--   less than 24 hours    -> Late Cancelled (FR-14): package - 1, or an
--                            unpaid payment with the session price.
--   FR-09: the trainer gets a notification in both cases.
--   The time becomes bookable again: the old time row stays linked to the
--   cancelled session, and a NEW free row with the same trainer, date,
--   start and end is added (one time <-> at most one session).
create or replace function public.cancel_session(p_session_id uuid)
returns json
language plpgsql security definer set search_path = public as $$
declare
  v_s public.sessions;
  v_pkg uuid;
  v_status text;
  v_old public.available_times;
begin
  select * into v_s from public.sessions where id = p_session_id for update;
  if not found or v_s.client_id <> auth.uid() then
    raise exception 'NOT_ALLOWED';
  end if;
  if v_s.status <> 'Booked' then
    raise exception 'FINAL_STATE';
  end if;
  if now() >= v_s.date_time then
    raise exception 'ALREADY_STARTED';
  end if;

  if v_s.date_time - now() >= interval '24 hours' then
    v_status := 'Cancelled';
  else
    v_status := 'Late Cancelled';                                    -- FR-14
    v_pkg := public.usable_package(v_s.client_id);
    if v_pkg is not null then
      update public.packages set remaining_sessions = remaining_sessions - 1 where id = v_pkg;
    else
      insert into public.payments (session_id, amount, date, method, paid)
      values (v_s.id, public.session_price(), public.amman_today(), null, false);
    end if;
  end if;

  update public.sessions set status = v_status, package_id = v_pkg where id = p_session_id;

  -- Offer the same time again (the start is still in the future: checked above).
  select * into v_old from public.available_times where id = v_s.time_id;
  begin
    insert into public.available_times (trainer_id, date, start_time, end_time, is_booked)
    values (v_old.trainer_id, v_old.date, v_old.start_time, v_old.end_time, false);
  exception when raise_exception then
    null;   -- the trainer already offers an overlapping time: nothing to add
  end;

  insert into public.notifications (user_id, session_id, type)                -- FR-09
  values (v_s.trainer_id, v_s.id, 'Cancellation')
  on conflict do nothing;

  return json_build_object('status', v_status, 'package_used', v_pkg is not null);
end $$;

-- FR-07: after ending the session, the trainer records the payment.
create or replace function public.record_payment(p_session_id uuid, p_amount numeric,
                                                 p_date date, p_method text)
returns public.payments
language plpgsql security definer set search_path = public as $$
declare
  v_s public.sessions;
  v_p public.payments;
begin
  select * into v_s from public.sessions where id = p_session_id;
  if not found or v_s.trainer_id <> auth.uid() then
    raise exception 'NOT_ALLOWED';
  end if;
  if v_s.status <> 'Ended' then
    raise exception 'NOT_ENDED';
  end if;
  if p_method not in ('Cash', 'CliQ') then
    raise exception 'BAD_METHOD';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'BAD_AMOUNT';
  end if;
  if exists (select 1 from public.payments where session_id = p_session_id) then
    raise exception 'ALREADY_PAID';
  end if;

  insert into public.payments (session_id, amount, date, method, paid)
  values (v_s.id, p_amount, coalesce(p_date, public.amman_today()), p_method, true)
  returning * into v_p;
  return v_p;
end $$;

-- The client buys a package (supports FR-05, FR-06, FR-14, FR-15).
-- Only a Client, only 4 or 8 sessions, only when he has no usable package.
-- No payment is recorded for the purchase.
create or replace function public.buy_package(p_total int)
returns public.packages
language plpgsql security definer set search_path = public as $$
declare
  v_pkg public.packages;
begin
  if public.my_role() is distinct from 'Client' then
    raise exception 'NOT_ALLOWED';
  end if;
  if p_total is null or p_total not in (4, 8) then
    raise exception 'BAD_PACKAGE';
  end if;
  -- one purchase at a time for this client (two quick taps cannot buy twice)
  perform 1 from public.users where id = auth.uid() for update;
  if public.usable_package(auth.uid()) is not null then
    raise exception 'HAS_PACKAGE';
  end if;
  insert into public.packages (client_id, total_sessions, remaining_sessions, purchase_date, active)
  values (auth.uid(), p_total, p_total, public.amman_today(), true)   -- expiry_date = purchase + 2 months (FR-15)
  returning * into v_pkg;
  return v_pkg;
end $$;

-- Creates an already-booked available time for a session start and returns
-- its id. Used by the sample data and by the upgrade below (sessions made
-- before time_id existed), so every session points to its exact time.
create or replace function public.booked_time(p_trainer uuid, p_start timestamptz) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_local timestamp := p_start at time zone 'Asia/Amman';
  v_id uuid;
begin
  insert into public.available_times (trainer_id, date, start_time, end_time, is_booked)
  values (p_trainer, v_local::date, v_local::time,
          case when v_local::time > time '22:59:59' then time '23:59:59'
               else v_local::time + interval '1 hour' end,
          true)
  returning id into v_id;
  return v_id;
end $$;

-- FR-18: a logged-in user corrects his own full name and phone.
-- Only these two columns of his own row change; role, email and
-- data_consent never change here. Same rules as sign up.
-- (Direct updates of public.users stay Manager-only through RLS.)
create or replace function public.update_my_profile(p_full_name text, p_phone text)
returns public.users
language plpgsql security definer set search_path = public as $$
declare
  v_row public.users;
begin
  if auth.uid() is null then raise exception 'NOT_ALLOWED'; end if;
  if not public.valid_full_name(trim(p_full_name)) then raise exception 'INVALID_NAME'; end if;
  if not public.valid_phone(trim(p_phone)) then raise exception 'INVALID_PHONE'; end if;
  update public.users
  set full_name = trim(p_full_name), phone = trim(p_phone)
  where id = auth.uid()
  returning * into v_row;
  if v_row.id is null then raise exception 'NOT_ALLOWED'; end if;
  return v_row;
end $$;

-- UPGRADE (continued): link older sessions to a time, then make time_id
-- required, as in the ERD (every session books exactly one time).
do $$
declare r record;
begin
  for r in select id, trainer_id, date_time from public.sessions where time_id is null loop
    update public.sessions set time_id = public.booked_time(r.trainer_id, r.date_time) where id = r.id;
  end loop;
end $$;
alter table public.sessions alter column time_id set not null;

-- =====================================================================
-- 5. REMINDERS AND PACKAGE EXPIRY
--    Runs every 5 minutes (pg_cron) and also each time the app opens a
--    Home or Notifications screen. Safe to run many times.
-- =====================================================================
create or replace function public.run_scheduled_jobs() returns void
language plpgsql security definer set search_path = public as $$
begin
  -- FR-15: the package ends two months after the purchase date.
  update public.packages set active = false
  where active and expiry_date <= public.amman_today();

  -- FR-11: 24 hours before, only if booked more than 24 hours before.
  insert into public.notifications (user_id, session_id, type)
  select s.client_id, s.id, 'Reminder 24h'
  from public.sessions s
  where s.status = 'Booked'
    and s.booked_at < s.date_time - interval '24 hours'
    and now() >= s.date_time - interval '24 hours'
    and now() <  s.date_time - interval '1 hour'
  on conflict do nothing;

  -- FR-10: 1 hour before.
  insert into public.notifications (user_id, session_id, type)
  select s.client_id, s.id, 'Reminder 1h'
  from public.sessions s
  where s.status = 'Booked'
    and now() >= s.date_time - interval '1 hour'
    and now() <  s.date_time
  on conflict do nothing;
end $$;

-- Schedule it every 5 minutes with pg_cron when it is available.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule(jobid) from cron.job where jobname = 'fitpro-jobs';
  perform cron.schedule('fitpro-jobs', '*/5 * * * *', 'select public.run_scheduled_jobs()');
exception when others then
  raise notice 'pg_cron not available (%). Reminders still run when the app opens.', sqlerrm;
end $$;

-- =====================================================================
-- 6. SECURITY RULES (Row Level Security)
--    NFR-02: a trainer sees only his own clients' data. These rules are
--    checked by the database for every query, whatever the screen does.
-- =====================================================================
alter table public.app_settings    enable row level security;
alter table public.users           enable row level security;
alter table public.available_times enable row level security;
alter table public.packages        enable row level security;
alter table public.sessions        enable row level security;
alter table public.payments        enable row level security;
alter table public.notifications   enable row level security;

-- Is this client one of the logged-in trainer's clients?
create or replace function public.is_my_client(p_client uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.sessions
                 where trainer_id = auth.uid() and client_id = p_client)
$$;

drop policy if exists settings_read on public.app_settings;
create policy settings_read on public.app_settings for select to authenticated using (true);

-- users
drop policy if exists users_read on public.users;
create policy users_read on public.users for select to authenticated using (
  id = auth.uid()                                         -- myself
  or role = 'Trainer'                                     -- trainer names, to choose a trainer
  or public.my_role() in ('Secretary', 'Manager')
  or (public.my_role() = 'Trainer' and public.is_my_client(id))   -- NFR-02
);
drop policy if exists users_manager_update on public.users;
create policy users_manager_update on public.users for update to authenticated
  using (public.my_role() = 'Manager') with check (public.my_role() = 'Manager');

-- available_times: everyone logged in can see them (FR-01);
-- only the trainer adds or removes his own (FR-04).
drop policy if exists times_read on public.available_times;
create policy times_read on public.available_times for select to authenticated using (true);
-- A trainer can only add free times and remove times that are not booked.
drop policy if exists times_insert on public.available_times;
create policy times_insert on public.available_times for insert to authenticated
  with check (trainer_id = auth.uid() and public.my_role() = 'Trainer' and is_booked = false);
drop policy if exists times_delete on public.available_times;
create policy times_delete on public.available_times for delete to authenticated
  using (trainer_id = auth.uid() and public.my_role() = 'Trainer' and is_booked = false);

-- sessions: read only. Changes happen through the functions in part 4.
drop policy if exists sessions_read on public.sessions;
create policy sessions_read on public.sessions for select to authenticated using (
  client_id = auth.uid()
  or trainer_id = auth.uid()                              -- NFR-02
  or public.my_role() in ('Secretary', 'Manager')
);

-- packages: read only.
drop policy if exists packages_read on public.packages;
create policy packages_read on public.packages for select to authenticated using (
  client_id = auth.uid()
  or public.my_role() = 'Manager'
  or (public.my_role() = 'Trainer' and public.is_my_client(client_id))   -- NFR-02
);

-- payments: read only (recorded through record_payment). The client of a
-- payment is found through its session.
drop policy if exists payments_read on public.payments;
create policy payments_read on public.payments for select to authenticated using (
  public.my_role() = 'Manager'
  or exists (select 1 from public.sessions s
             where s.id = payments.session_id
               and (s.client_id = auth.uid()          -- the client's own payments
                    or s.trainer_id = auth.uid()))    -- NFR-02: only his own sessions
);

-- notifications: each user sees only his own.
drop policy if exists notifications_read on public.notifications;
create policy notifications_read on public.notifications for select to authenticated
  using (user_id = auth.uid());

-- Nobody can write these tables directly from the app.
revoke insert, update, delete on public.sessions, public.packages, public.payments,
  public.notifications, public.app_settings from anon, authenticated;
revoke insert, delete on public.users from anon, authenticated;
revoke update on public.available_times from anon, authenticated;  -- is_booked changes only through book_session
revoke all on all tables in schema public from anon;

-- Internal functions are not callable from the app.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_confirmed() from public, anon, authenticated;
revoke execute on function public.check_available_time() from public, anon, authenticated;
revoke execute on function public.usable_package(uuid) from public, anon, authenticated;
revoke execute on function public.book_session(uuid, uuid) from public, anon;
revoke execute on function public.end_session(uuid) from public, anon;
revoke execute on function public.cancel_session(uuid) from public, anon;
revoke execute on function public.record_payment(uuid, numeric, date, text) from public, anon;
revoke execute on function public.buy_package(int) from public, anon;
revoke execute on function public.update_my_profile(text, text) from public, anon;
grant execute on function public.update_my_profile(text, text) to authenticated;
revoke execute on function public.check_users_row() from public, anon, authenticated;
revoke execute on function public.run_scheduled_jobs() from public, anon;
revoke execute on function public.booked_time(uuid, timestamptz) from public, anon, authenticated;

-- =====================================================================
-- 7. DEMO DATA AND TEST ACCOUNTS
--    All dates are relative to the day you run this file.
--    To refresh the demo later (for example before presenting), run:
--        select public.seed_demo_data();
-- =====================================================================

-- Creates (or resets) one login account with a fixed id.
create or replace function public.create_demo_user(p_id uuid, p_email text, p_password text,
                                                   p_full_name text, p_phone text, p_role text)
returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not exists (select 1 from auth.users where id = p_id) then
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
                            email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                            created_at, updated_at, confirmation_token, recovery_token,
                            email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated',
            p_email, extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}'::jsonb,
            jsonb_build_object('full_name', p_full_name, 'phone', p_phone, 'data_consent', true),
            now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider,
                                 last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), p_id, p_id::text,
            jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true),
            'email', now(), now(), now());
  else
    update auth.users
    set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
        email = p_email, email_confirmed_at = coalesce(email_confirmed_at, now())
    where id = p_id;
  end if;

  insert into public.users (id, full_name, email, phone, role, data_consent)
  values (p_id, p_full_name, p_email, p_phone, p_role, true)
  on conflict (id) do update
    set full_name = excluded.full_name, email = excluded.email,
        phone = excluded.phone, role = excluded.role, data_consent = true;
end $$;

create or replace function public.seed_demo_data() returns void
language plpgsql security definer set search_path = public as $$
declare
  v_manager   uuid := '00000000-0000-4000-a000-000000000001';
  v_secretary uuid := '00000000-0000-4000-a000-000000000002';
  v_ahmad     uuid := '00000000-0000-4000-a000-000000000003';
  v_sara      uuid := '00000000-0000-4000-a000-000000000004';
  v_omar      uuid := '00000000-0000-4000-a000-000000000005';
  v_mohammad  uuid := '00000000-0000-4000-a000-000000000006';
  v_khaled    uuid := '00000000-0000-4000-a000-000000000007';
  v_today  date := public.amman_today();
  -- the NEXT Sunday (if today is Sunday, the Sunday of next week)
  v_sunday date := v_today + (7 - extract(dow from v_today)::int);
  v_sara_pkg uuid;
  v_omar_pkg uuid;
  v_session uuid;
  v_slot uuid;
  v_ts timestamptz;
begin
  -- Test accounts (one per role) + one extra client for the demo.
  perform public.create_demo_user(v_manager,   'manager@fitpro-demo.com',   'Manager#2026',   'Lina Haddad', '0790000001', 'Manager');
  perform public.create_demo_user(v_secretary, 'secretary@fitpro-demo.com', 'Secretary#2026', 'Rana Khalil', '0790000002', 'Secretary');
  perform public.create_demo_user(v_ahmad,     'ahmad@fitpro-demo.com',     'Trainer#2026',   'Ahmad',       '0790000003', 'Trainer');
  perform public.create_demo_user(v_sara,      'sara@fitpro-demo.com',      'Client#2026',    'Sara',        '0790000004', 'Client');
  perform public.create_demo_user(v_omar,      'omar@fitpro-demo.com',      'Client#2026',    'Omar Saleh',  '0790000005', 'Client');
  perform public.create_demo_user(v_mohammad,  'mohammad@fitpro-demo.com',  'Trainer#2026',   'Mohammad Ali', '0790000006', 'Trainer');
  perform public.create_demo_user(v_khaled,    'khaled@fitpro-demo.com',    'Trainer#2026',   'Khaled Hasan', '0790000007', 'Trainer');

  -- Remove the old demo data (only rows linked to the demo accounts).
  delete from public.notifications where user_id in (v_ahmad, v_mohammad, v_khaled, v_sara, v_omar);
  delete from public.sessions where trainer_id in (v_ahmad, v_mohammad, v_khaled) or client_id in (v_sara, v_omar);
  delete from public.packages where client_id in (v_sara, v_omar);
  delete from public.available_times where trainer_id in (v_ahmad, v_mohammad, v_khaled);

  -- Sara: package of 8 sessions, 5 remaining (3 already used).
  insert into public.packages (client_id, total_sessions, remaining_sessions, purchase_date, active)
  values (v_sara, 8, 5, v_today - 20, true) returning id into v_sara_pkg;
  -- (past sessions get an already-booked time through booked_time)
  insert into public.sessions (client_id, trainer_id, date_time, booked_by, booked_at, status, package_id, time_id)
  select v_sara, v_ahmad, ts, 'Client', ts - interval '3 days', 'Ended', v_sara_pkg, public.booked_time(v_ahmad, ts)
  from (select ((v_today - d) + time '17:00') at time zone 'Asia/Amman' as ts
        from unnest(array[15, 10, 5]) as d) x;

  -- Omar: an EXPIRED package (FR-15), so he has no usable package.
  insert into public.packages (client_id, total_sessions, remaining_sessions, purchase_date, active)
  values (v_omar, 4, 1, (v_today - interval '3 months')::date, false) returning id into v_omar_pkg;
  -- Omar: an ended session that was paid in cash...
  v_ts := ((v_today - 9) + time '18:00') at time zone 'Asia/Amman';
  insert into public.sessions (client_id, trainer_id, date_time, booked_by, booked_at, status, time_id)
  values (v_omar, v_ahmad, v_ts, 'Secretary', v_ts - interval '2 days', 'Ended', public.booked_time(v_ahmad, v_ts))
  returning id into v_session;
  insert into public.payments (session_id, amount, date, method, paid)
  values (v_session, 12, v_today - 9, 'Cash', true);
  -- ...and one ended session with NO payment recorded (shows FR-08).
  v_ts := ((v_today - 3) + time '18:00') at time zone 'Asia/Amman';
  insert into public.sessions (client_id, trainer_id, date_time, booked_by, booked_at, status, time_id)
  values (v_omar, v_ahmad, v_ts, 'Client', v_ts - interval '2 days', 'Ended', public.booked_time(v_ahmad, v_ts));

  -- A Booked session for Ahmad that started earlier today, so "End session"
  -- and "Record payment" can be tested right away.
  v_ts := greatest(date_trunc('minute', now()) - interval '1 hour', v_today::timestamp at time zone 'Asia/Amman');
  insert into public.sessions (client_id, trainer_id, date_time, booked_by, booked_at, status, time_id)
  values (v_sara, v_ahmad, v_ts, 'Client', now() - interval '2 days', 'Booked', public.booked_time(v_ahmad, v_ts));

  -- Ahmad's available times on the next Sunday: 4, 5 and 6 PM.
  insert into public.available_times (trainer_id, date, start_time, end_time) values
    (v_ahmad, v_sunday, '16:00', '17:00'),
    (v_ahmad, v_sunday, '17:00', '18:00'),
    (v_ahmad, v_sunday, '18:00', '19:00');

  -- Sara booked Ahmad at 5 PM: 5 PM is marked is_booked = true (FR-03),
  -- so only 4 PM and 6 PM are shown to clients.
  update public.available_times set is_booked = true
  where trainer_id = v_ahmad and date = v_sunday and start_time = '17:00'
  returning id into v_slot;
  insert into public.sessions (client_id, trainer_id, date_time, booked_by, booked_at, status, time_id)
  values (v_sara, v_ahmad, (v_sunday + time '17:00') at time zone 'Asia/Amman',
          'Client', now() - interval '2 days', 'Booked', v_slot);

  -- Two more trainers with free times on the next days, so the client
  -- sees 3 trainers on the booking screen.
  insert into public.available_times (trainer_id, date, start_time, end_time) values
    (v_mohammad, v_today + 1, '09:00', '10:00'),
    (v_mohammad, v_today + 1, '10:00', '11:00'),
    (v_mohammad, v_today + 2, '18:00', '19:00'),
    (v_khaled,   v_today + 1, '17:00', '18:00'),
    (v_khaled,   v_today + 2, '19:00', '20:00'),
    (v_khaled,   v_today + 3, '11:00', '12:00');

  perform public.run_scheduled_jobs();
end $$;

revoke execute on function public.create_demo_user(uuid, text, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.seed_demo_data() from public, anon, authenticated;

select public.seed_demo_data();
