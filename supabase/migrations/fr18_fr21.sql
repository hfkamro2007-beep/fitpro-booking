-- FR-18 and FR-21. Run once in the Supabase SQL Editor (safe to re-run).
-- No table or column is added, removed or renamed.
-- supabase/setup.sql already contains the same function.
--
-- FR-18: a logged-in user corrects his own full name and phone.
-- Only these two columns of his own row change; role, email and
-- data_consent never change here. Same rules as sign up.
-- (Direct updates of public.users stay Manager-only through RLS.)
--
-- FR-21 (All bookings screen) needs no SQL: the Manager can already read
-- every session, user and payment.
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

revoke execute on function public.update_my_profile(text, text) from public, anon;
grant execute on function public.update_my_profile(text, text) to authenticated;
