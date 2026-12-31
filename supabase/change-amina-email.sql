-- ANOTHER EMAIL FOR AMINA, the sample owner. Belmont runs this in Supabase's SQL Editor. Never run it for Belmont.
-- It works while the lock on the shared log ins is on.
--
-- 1. Type the new email in the line below, between the two ' marks. 2. Run.
-- The password stays the same, and nobody is logged out. From then on, "Forgot password" writes to the new email.
-- It never touches: any other log in, and every home, tenant and payment. If anything else is different, it cancels everything.

do $new_email$
declare
  typed constant text := 'TYPE THE NEW EMAIL HERE';

  new_email constant text := lower(btrim(typed));
  amina uuid;
  before text;
  after text;
  look constant text := $look$
    select md5(concat_ws('/', (select string_agg(x::text, ',' order by x.id) from auth.users x where x.id <> $1),
      (select string_agg(x::text, ',' order by x.id) from auth.identities x where x.user_id <> $1),
      (select concat_ws(' ', x.encrypted_password, x.raw_app_meta_data, x.raw_user_meta_data) from auth.users x where x.id = $1),
      (select string_agg(x::text, ',' order by x.id) from public.profiles x), (select string_agg(x::text, ',' order by x.id) from public.properties x)))
  $look$;
begin
  if new_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then
    raise exception 'Type the new email first, like name@example.com. Nothing was changed';
  end if;
  select owner_id into amina from public.properties where id = 'a0000000-0000-4000-8000-000000000001'; -- the owner of the first sample home
  if amina is null then
    raise exception 'Amina was not found. Nothing was changed. Tell Claude';
  end if;
  if exists (select from auth.users where lower(email) = new_email and id <> amina) then
    raise exception 'Another log in already has this email. Nothing was changed';
  end if;

  execute look into before using amina;
  update auth.users set email = new_email, updated_at = now(), email_change = '', email_change_token_new = '', email_change_token_current = '',
    email_change_confirm_status = 0, recovery_token = '' where id = amina;
  update auth.identities set identity_data = identity_data || jsonb_build_object('email', new_email), updated_at = now() where user_id = amina and provider = 'email';
  delete from auth.one_time_tokens where user_id = amina; -- old reset links stop working
  execute look into after using amina;
  if before is distinct from after then
    raise exception 'Something else would change too, so nothing was changed. Tell Claude';
  end if;
end $new_email$;

select 'Done. Amina logs in with this email now.' as result, email from auth.users
where id = (select owner_id from public.properties where id = 'a0000000-0000-4000-8000-000000000001');
