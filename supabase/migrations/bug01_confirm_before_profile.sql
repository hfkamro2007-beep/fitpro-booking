-- BUG-01: create the public.users profile only after the email is confirmed.
-- Run once in the Supabase SQL Editor on the live project (safe to re-run).
-- supabase/setup.sql already contains the same changes.

-- 1. Sign up: keep all checks, but insert the profile only if the email is
--    already confirmed (for example accounts made by create_demo_user).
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

-- 2. Creates the Client profile when the user confirms the email.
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

drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row execute function public.handle_user_confirmed();

revoke execute on function public.handle_user_confirmed() from public, anon, authenticated;
