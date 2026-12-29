-- Counts wrong log in tries, so nobody can keep guessing a password.
-- Only the app's server can use this, with the secret key. It sends scrambled emails and addresses, never the real ones.

create table private.login_tries (
  id bigint generated always as identity primary key,
  email_hash text not null,
  address_hash text not null,
  tried_at timestamptz not null default now()
);
create index on private.login_tries (email_hash, tried_at);
create index on private.login_tries (address_hash, tried_at);
alter table private.login_tries enable row level security; -- no rules, so nobody reads it directly
revoke all on private.login_tries from public, anon, authenticated, service_role;

-- Call this before checking a password. It writes the try down first, so many tries at the same moment all count.
-- It gives a try number, or how many seconds to wait.
create function public.start_login_try(email_hash text, address_hash text, out try_id bigint, out wait_seconds integer)
language plpgsql security definer set search_path = '' as $$
declare
  free_at timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended('login_tries', 0)); -- one at a time

  select max(t.free_at) into free_at from (
    -- same email, same internet connection: 5 in 15 minutes
    (select l.tried_at + interval '15 minutes' as free_at from private.login_tries l
     where l.email_hash = start_login_try.email_hash and l.address_hash = start_login_try.address_hash
     order by l.tried_at desc offset 4 limit 1)
    union all
    -- same email, from anywhere: 20 in 1 hour
    (select l.tried_at + interval '1 hour' from private.login_tries l
     where l.email_hash = start_login_try.email_hash
     order by l.tried_at desc offset 19 limit 1)
    union all
    -- same connection, any email: 30 in 15 minutes. Higher, because many phones can share one connection.
    (select l.tried_at + interval '15 minutes' from private.login_tries l
     where l.address_hash = start_login_try.address_hash
     order by l.tried_at desc offset 29 limit 1)
  ) t;

  if free_at > clock_timestamp() then
    wait_seconds := ceil(extract(epoch from free_at - clock_timestamp()));
    return;
  end if;

  insert into private.login_tries (email_hash, address_hash, tried_at)
  values (start_login_try.email_hash, start_login_try.address_hash, clock_timestamp())
  returning id into try_id;
end $$;

-- After a right password, forget the wrong tries for that email from that connection.
-- If the password was never checked, for example because Supabase was down, forget only this try.
create function public.forget_login_try(try_id bigint, password_was_right boolean) returns void
language sql security definer set search_path = '' as $$
  delete from private.login_tries l using private.login_tries this
  where this.id = try_id
    and (l.id = this.id
      or (password_was_right and l.email_hash = this.email_hash and l.address_hash = this.address_hash));
$$;

revoke execute on function public.start_login_try(text, text), public.forget_login_try(bigint, boolean) from public, anon, authenticated;
grant execute on function public.start_login_try(text, text), public.forget_login_try(bigint, boolean) to service_role;

-- Every hour, delete tries that are more than a day old.
create extension if not exists pg_cron;
select cron.schedule('delete-old-login-tries', '17 * * * *',
  $$delete from private.login_tries where tried_at < now() - interval '1 day'$$);
