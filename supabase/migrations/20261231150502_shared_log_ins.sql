-- The 7 log ins that Belmont's testers share. While one is in this list, nobody can change its password or email
-- through Supabase's log in service: not in the app, not around it, and not with a reset link.
-- Belmont's own commands in the SQL Editor still work: supabase/new-tester-passwords.sql, change-amina-email.sql and remove-lock.sql.

create table private.shared_log_ins (
  person_id uuid primary key references auth.users (id) on delete cascade
);
alter table private.shared_log_ins enable row level security;
revoke all on private.shared_log_ins from public, anon, authenticated, service_role;

create function private.keep_shared_log_in() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- session_user is who opened the connection. Supabase's log in service uses this name, the SQL Editor another one.
  if session_user = 'supabase_auth_admin' and exists (select from private.shared_log_ins where person_id = old.id) then
    raise exception 'This log in is shared by testers and cannot be changed' using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;
revoke execute on function private.keep_shared_log_in() from public, anon, authenticated;

-- A log in changes other columns, such as the last time, so it never gets here.
create trigger keep_shared_log_in before update on auth.users for each row
when (new.encrypted_password is distinct from old.encrypted_password
  or new.email is distinct from old.email or new.email_change is distinct from old.email_change
  or new.phone is distinct from old.phone or new.phone_change is distinct from old.phone_change
  or new.raw_user_meta_data is distinct from old.raw_user_meta_data)
execute function private.keep_shared_log_in();

-- For the message on the new password page. Someone can only ask it about the own log in.
create function public.my_log_in_is_shared() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from private.shared_log_ins where person_id = (select auth.uid()));
$$;
revoke execute on function public.my_log_in_is_shared() from public, anon;
grant execute on function public.my_log_in_is_shared() to authenticated;

-- Amina is the owner of the first sample home, whatever the email is. A new practice copy has no people yet, so it starts without a lock.
do $$
declare
  found integer;
begin
  insert into private.shared_log_ins
  select owner_id from public.properties where id = 'a0000000-0000-4000-8000-000000000001'
  union
  select id from auth.users where email in ('rehema@example.com', 'baraka@example.com', 'asha@example.com', 'juma@example.com', 'joseph@example.com', 'salma@example.com');
  get diagnostics found = row_count;
  if found not in (0, 7) then
    raise exception 'Found % of the 7 shared log ins, so nothing was changed', found;
  end if;
end $$;
