-- NEW PASSWORDS FOR THE TESTERS. Belmont runs this in Supabase's SQL Editor after a tester. Never run it for Belmont.
--
-- It makes a new password for each of the 7 shared log ins and shows them once, at the bottom. Nobody types or sends a password.
-- It logs out everyone who uses one of these log ins, on every phone, and cancels an email change or a reset link that is still waiting.
-- It never touches: any other log in, and every home, tenant, payment and visit. If anything else is different, it cancels everything.
-- For only some people, take the other names out of the list below.
--
-- The passwords are not saved in a readable form anywhere. If you close the page too early, run it again.

do $new_passwords$
declare
  names constant text[] := array['Amina', 'Rehema', 'Baraka', 'Asha', 'Juma', 'Joseph', 'Salma'];
  letters constant text := 'abcdefghjkmnpqrstuvwxyz23456789'; -- without i, l, o, 0 and 1, which look alike
  person text;
  found_id uuid;
  secret text;
  bytes bytea;
  made jsonb := '[]';
  people uuid[] := '{}';
  before text;
  look constant text := $look$
    select md5(concat_ws('/', (select string_agg(x::text, ',' order by x.id) from auth.users x where x.id <> all($1)),
      (select string_agg(concat_ws(' ', x.id, x.email), ',' order by x.id) from auth.users x), (select string_agg(x::text, ',' order by x.id) from public.profiles x)))
  $look$;
  after text;
begin
  foreach person in array names loop
    if person = 'Amina' then -- the owner of the first sample home, whatever the email is
      select owner_id into found_id from public.properties where id = 'a0000000-0000-4000-8000-000000000001';
    else
      select id into found_id from auth.users where email = lower(person) || '@example.com';
    end if;
    if found_id is null then
      raise exception 'The log in of % was not found, perhaps because a tester changed its email. Nothing was changed. Tell Claude', person;
    end if;
    secret := '';
    while length(secret) < 14 loop
      bytes := extensions.gen_random_bytes(1);
      if length(secret) in (4, 9) then
        secret := secret || '-';
      elsif get_byte(bytes, 0) < 248 then -- 248 is 8 times 31, so each letter has the same chance
        secret := secret || substr(letters, get_byte(bytes, 0) % 31 + 1, 1);
      end if;
    end loop;
    people := people || found_id;
    made := made || jsonb_build_object('id', found_id, 'person', person, 'email', (select email from auth.users where id = found_id), 'password', secret);
  end loop;

  execute look into before using people;
  update auth.users u set encrypted_password = extensions.crypt(n.password, extensions.gen_salt('bf', 10)), updated_at = now(),
    email_change = '', email_change_token_new = '', email_change_token_current = '', email_change_confirm_status = 0,
    recovery_token = '', reauthentication_token = '', confirmation_token = ''
  from jsonb_to_recordset(made) as n (id uuid, password text) where n.id = u.id;
  delete from auth.one_time_tokens where user_id = any(people);
  delete from auth.mfa_factors where user_id = any(people);
  delete from auth.sessions where user_id = any(people); -- this logs them out, on every phone
  execute look into after using people;
  if before is distinct from after then
    raise exception 'Something else would change too, so nothing was changed. Tell Claude';
  end if;
  perform set_config('testers.passwords', made::text, false);
end $new_passwords$;

-- Shows them, and forgets them at the same moment.
with made as materialized (select current_setting('testers.passwords')::jsonb as list),
  forget as materialized (select set_config('testers.passwords', '[]', false) from made)
select one ->> 'person' as "Log in", one ->> 'email' as "Email", one ->> 'password' as "New password"
from made cross join forget cross join lateral jsonb_array_elements(made.list) as one;
