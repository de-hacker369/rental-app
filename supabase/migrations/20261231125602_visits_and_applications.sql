-- Visits, applications, invites and "Cancel this move-in".
-- Only adds things, so the version of the app that is already online keeps working. That version never answers a request.
-- Everything that touches a home at the same time (applying, accepting, cancelling) waits in one line, so two phones never both win.

------------------------------------------------------------------- the day of the app

-- The app shows a fixed day in the demo. The database must use the same one. Empty means the real day in Dar es Salaam.
-- Keep it the same as DEMO_TODAY in the app. For real users, empty both.
create table private.settings (
  only_row boolean primary key default true check (only_row),
  app_day date
);
insert into private.settings (app_day) values ('2026-12-29');
alter table private.settings enable row level security; -- no rules, so nobody reads it directly
revoke all on private.settings from public, anon, authenticated, service_role;

create or replace function private.today() returns date
language sql stable security definer set search_path = '' as $$
  select coalesce((select app_day from private.settings), (now() at time zone 'Africa/Dar_es_Salaam')::date)
$$;

create or replace function private.check_cost_date() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.spent_on > private.today() then
    raise exception 'The date of a cost is in the future' using errcode = 'check_violation';
  end if;
  return new;
end $$;

------------------------------------------------------------------- new columns

alter table public.invites add column stopped_at timestamptz; -- a newer link replaced it
grant select (stopped_at) on public.invites to authenticated;

-- "closed" says why the app itself declined it. Empty with "declined" means that the owner said no.
alter table public.viewings add column answered_at timestamptz,
  add column closed text check (closed = 'taken');
grant select (answered_at, closed) on public.viewings to authenticated;

-- The rent and the months that the person saw when applying.
alter table public.applications add column monthly_rent integer check (monthly_rent between 1 and 1000000000),
  add column months_per_payment integer check (months_per_payment in (3, 6, 12)),
  add column answered_at timestamptz,
  add column closed text check (closed in ('taken', 'other home'));
update public.applications a set monthly_rent = u.monthly_rent, months_per_payment = u.months_per_payment
from public.units u where u.id = a.unit_id;

create function private.copy_rent() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.monthly_rent is null or new.months_per_payment is null then
    select monthly_rent, months_per_payment into new.monthly_rent, new.months_per_payment from public.units where id = new.unit_id;
  end if;
  return new;
end $$;
create trigger copy_rent before insert on public.applications for each row execute function private.copy_rent();

-- One accepted visit, or one invite, makes one application.
create unique index one_application_for_a_visit on public.applications (viewing_id);
create unique index one_application_for_an_invite on public.applications (invite_id);

-- A move-in that was cancelled "ends" the day before it starts, so every rule for people who left counts for it at once.
alter table public.tenancies add column application_id uuid unique references public.applications (id) on delete restrict,
  add column was_listed boolean not null default false,
  add column cancelled_at timestamptz;
alter table public.tenancies drop constraint tenancies_check1;
alter table public.tenancies add constraint moved_out_after_start check (
  case when cancelled_at is null then moved_out_on is null or moved_out_on >= start_on else moved_out_on = start_on - 1 end);
alter table public.tenancies drop constraint one_tenancy_at_a_time;
alter table public.tenancies add constraint one_tenancy_at_a_time exclude using gist (
  unit_id with =, daterange(start_on, coalesce(moved_out_on, 'infinity'::date), '[]') with &&
) where (cancelled_at is null);
-- One person gets one home.
create unique index one_home_for_a_person on public.tenancies (tenant_id) where moved_out_on is null;

------------------------------------------------------------------- private tables

-- For the limits. The connection is scrambled by the app, the phone number here. Deleted after a day.
create table private.visit_tries (
  id bigint generated always as identity primary key,
  phone_hash text not null,
  connection_hash text not null,
  tried_at timestamptz not null default now()
);
create index on private.visit_tries (phone_hash, tried_at);
create index on private.visit_tries (connection_hash, tried_at);

-- Which account belongs to which visit or invite, so trying again never makes a second one.
-- It also tells put-sample-data-back.sql which accounts were made by applying, and for which home.
create table private.account_places (
  source_id uuid primary key, -- the visit or the invite
  account_id uuid not null unique default gen_random_uuid(),
  property_id uuid not null,
  tries integer not null default 1,
  first_try_at timestamptz not null default now()
);

-- Only the scrambled codes of links whose home was deleted, so those links can say so.
create table private.closed_links (
  link_hash text primary key,
  closed_at timestamptz not null default now()
);

alter table private.visit_tries enable row level security;
alter table private.account_places enable row level security;
alter table private.closed_links enable row level security;
revoke all on private.visit_tries, private.account_places, private.closed_links from public, anon, authenticated, service_role;

select cron.schedule('delete-old-visit-tries', '27 * * * *',
  $$delete from private.visit_tries where tried_at < now() - interval '1 day'$$);

create function private.keep_closed_link() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.closed_links (link_hash) values (coalesce(to_jsonb(old) ->> 'link_hash', to_jsonb(old) ->> 'token_hash')) on conflict do nothing;
  return old;
end $$;
create trigger keep_closed_link after delete on public.viewings for each row execute function private.keep_closed_link();
create trigger keep_closed_link after delete on public.invites for each row execute function private.keep_closed_link();

------------------------------------------------------------------- small helpers

-- A link holds a long random code. The database keeps only this scrambled form of it.
create function private.scramble(token text) returns text
language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(token, 'UTF8')), 'hex')
$$;
create function private.is_token(token text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(token ~ '^[A-Za-z0-9_-]{43}$', false)
$$;

-- "0700 000 006", "+255 700 000 006" and "255700000006" are the same phone.
create function private.phone_key(phone text) returns text
language sql immutable set search_path = '' as $$
  select case when phone like '+%' then d when d like '00%' then substr(d, 3) when d like '0%' then '255' || substr(d, 2)
    when length(d) <= 9 then '255' || d else d end
  from (select regexp_replace(phone, '\D', '', 'g') as d) as digits
$$;

create function private.one_line() returns void
language sql volatile set search_path = '' as $$
  select pg_advisory_xact_lock(hashtextextended('homes', 0))
$$;

create function private.is_empty(unit uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.units where id = unit)
    and not exists (select from public.tenancies where unit_id = unit and moved_out_on is null)
$$;

-- The first day that someone can move in.
create function private.first_day(unit uuid) returns date
language sql stable security definer set search_path = '' as $$
  select greatest(private.today(), u.free_from,
    (select max(t.moved_out_on) + 1 from public.tenancies t where t.unit_id = u.id and t.cancelled_at is null))
  from public.units u where u.id = unit
$$;

-- The empty rooms that a guest sees as one card: this one, and those in the same building with the same price and size.
create function private.empty_rooms(unit uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select other.id from public.units this
  join public.units other on other.property_id = this.property_id and (other.id = this.id or (
    other.monthly_rent = this.monthly_rent and other.months_per_payment = this.months_per_payment
    and other.bedrooms = this.bedrooms and other.bathrooms = this.bathrooms and other.parking = this.parking))
  where this.id = unit and private.is_empty(other.id)
$$;

-- An invite is for one room. Someone who visited can get any of the same rooms.
create function private.rooms_for(application public.applications) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select room from private.empty_rooms((application).unit_id) as room
  where (application).invite_id is null or room = (application).unit_id
$$;

create function private.has_home(person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.tenancies where tenant_id = person and moved_out_on is null)
$$;

-- What every link and the person who applied may see of a home. Never the map, the phone number or the owner's id.
create function private.home_facts(unit uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('homeId', p.id, 'unitId', u.id, 'name', p.name, 'type', p.type, 'area', p.area,
    'bedrooms', u.bedrooms, 'bathrooms', u.bathrooms, 'parking', u.parking,
    'rent', u.monthly_rent, 'months', u.months_per_payment, 'freeFrom', private.first_day(u.id), 'listed', u.on_public_list,
    'photos', coalesce((select jsonb_agg(f.path order by f.position) from public.photos f where f.property_id = p.id and f.unit_id is null), '[]'))
  from public.units u join public.properties p on p.id = u.property_id where u.id = unit
$$;

------------------------------------------------------------------- who can read whom

-- The owner keeps the name of everyone who applied. The phone number of someone who was declined stays 30 days, to tell them.
create or replace function private.is_my_tenant_or_applicant(person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.tenancies where tenant_id = person and private.owns_unit(unit_id))
      or exists (select from public.applications where applicant_id = person and private.owns_unit(unit_id)
                 and (status <> 'declined' or answered_at > now() - interval '30 days'))
$$;
create function private.applied_to_me(person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.applications where applicant_id = person and private.owns_unit(unit_id))
$$;
drop policy "Read yourself, your owner or your tenants" on public.profiles;
create policy "Read yourself, your owner or your tenants" on public.profiles for select to authenticated
using (id = (select auth.uid()) or private.is_my_tenant_or_applicant(id) or private.applied_to_me(id) or private.is_my_landlord(id, false));

-- Nobody can write an answer directly any more. The functions below do it, with every rule.
revoke update (status) on public.viewings from authenticated;
revoke update (status) on public.applications from authenticated;
revoke insert (unit_id, token_hash) on public.invites from authenticated;
drop policy "Owners answer" on public.viewings;
drop policy "Owners answer" on public.applications;
drop policy "Owners add" on public.invites;

------------------------------------------------------------------- rules that hold for everyone, the server too

create or replace function private.change_tenancy() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.moved_out_on is not null then
    raise exception 'This tenancy has ended and cannot be changed' using errcode = 'check_violation';
  end if;
  if (to_jsonb(new) - '{moved_out_on,move_out_reason,still_living_on,cancelled_at}'::text[])
     is distinct from (to_jsonb(old) - '{moved_out_on,move_out_reason,still_living_on,cancelled_at}'::text[]) then
    raise exception 'Only "Moved out" or "Still living here" can be set on a tenancy' using errcode = 'check_violation';
  end if;
  if new.cancelled_at is not null and (old.start_on < private.today()
    or exists (select from public.payments where tenancy_id = old.id and status <> 'not received')) then
    raise exception 'A move-in is cancelled only before it starts and without payments' using errcode = 'check_violation';
  end if;
  if new.cancelled_at is null and new.moved_out_on > private.today() or new.still_living_on > private.today() then
    raise exception 'The date cannot be in the future' using errcode = 'check_violation';
  end if;
  return new;
end $$;

-- Waits for a cancel that is being saved at this moment, and the cancel waits for a payment that is being saved.
create function private.check_not_cancelled() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  cancelled timestamptz;
begin
  select cancelled_at into cancelled from public.tenancies where id = new.tenancy_id for share;
  if cancelled is not null then
    raise exception 'This move-in was cancelled' using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;
create trigger check_not_cancelled before insert on public.payments for each row execute function private.check_not_cancelled();

------------------------------------------------------------------- asking to visit (only the app's server, with the secret key)

-- p_unit is empty when someone chooses another time after a "no". Then the link, the name and the phone number stay.
-- saved, first (an earlier try was saved, with another time), form, day, gone, asked, many or unknown
create function public.ask_visit(p_token text, p_unit uuid, p_name text, p_phone text, p_day date, p_time time, p_connection text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  hash text := private.scramble(p_token);
  old public.viewings;
  home uuid := p_unit;
  visitor text := btrim(p_name);
  phone text := btrim(p_phone);
  phone_code text;
begin
  if not private.is_token(p_token) or p_day is null or p_time is null or coalesce(p_connection, '') = '' then return 'form'; end if;
  perform private.one_line();

  select * into old from public.viewings where link_hash = hash;
  if old.id is not null then
    -- A second tap, or a first try whose answer got lost on the way.
    if old.status <> 'declined' then
      return case when old.visit_on = p_day and old.visit_at = p_time then 'saved' else 'first' end;
    end if;
    home := old.unit_id; visitor := old.visitor_name; phone := old.visitor_phone;
    if exists (select from public.applications where viewing_id = old.id) then return 'gone'; end if;
  elsif p_unit is null then
    return case when exists (select from private.closed_links where link_hash = hash) then 'gone' else 'unknown' end;
  end if;

  if coalesce(length(visitor), 0) not between 1 and 100 or coalesce(phone, '') !~ '^\+?[0-9 ]{9,16}$'
    or length(private.phone_key(phone)) < 9 or p_time not in ('10:00', '14:00', '16:00') then return 'form'; end if;
  if p_day not between private.today() + 1 and private.today() + 30 then return 'day'; end if;
  -- The room can be taken while the same one next to it is still free.
  select r into home from private.empty_rooms(home) r join public.units u on u.id = r where u.on_public_list order by (r = home) desc, u.name limit 1;
  if home is null then return 'gone'; end if;

  if exists (select from public.viewings v join public.units u on u.id = v.unit_id
    where v.status = 'waiting' and u.property_id = (select property_id from public.units where id = home)
      and private.phone_key(v.visitor_phone) = private.phone_key(phone)) then return 'asked'; end if;
  phone_code := private.scramble(private.phone_key(phone));
  if (select count(*) from private.visit_tries t where t.phone_hash = phone_code and tried_at > now() - interval '1 day') >= 5
    or (select count(*) from private.visit_tries t where t.connection_hash = p_connection and tried_at > now() - interval '1 day') >= 20 then return 'many'; end if;

  if old.id is not null then
    -- The link goes to the new request. The old one stays in the owner's list, with a code that belongs to no link.
    update public.viewings set link_hash = encode(extensions.gen_random_bytes(32), 'hex') where id = old.id;
  end if;
  insert into public.viewings (unit_id, visitor_name, visitor_phone, visit_on, visit_at, link_hash) values (home, visitor, phone, p_day, p_time, hash);
  insert into private.visit_tries (phone_hash, connection_hash) values (phone_code, p_connection);
  return 'saved';
end $$;

------------------------------------------------------------------- opening a private link

-- Gives the one request of this link and nothing else. The map and the phone number are only in the answer when they may be seen.
create function public.read_visit(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  hash text := private.scramble(p_token);
  v public.viewings;
  applied text;
  is_open boolean;
  contacts jsonb;
begin
  select * into v from public.viewings where link_hash = hash;
  if v.id is null then
    return jsonb_build_object('state', case when exists (select from private.closed_links where link_hash = hash) then 'gone' else 'unknown' end);
  end if;
  select status into applied from public.applications where viewing_id = v.id;
  is_open := exists (select from private.empty_rooms(v.unit_id));
  if applied is null and (not is_open or (v.status = 'declined' and not exists (
    select from private.empty_rooms(v.unit_id) r join public.units u on u.id = r where u.on_public_list))) then
    return jsonb_build_object('state', 'gone');
  end if;
  if v.status = 'accepted' and is_open and coalesce(applied, 'waiting') = 'waiting' and private.today() < v.visit_on + 30 then
    select jsonb_build_object('map', l.google_maps_link, 'owner', o.name, 'phone', n.phone) into contacts
    from public.units u join public.properties p on p.id = u.property_id join public.profiles o on o.id = p.owner_id
    left join public.property_locations l on l.property_id = p.id left join public.phone_numbers n on n.person_id = o.id
    where u.id = v.unit_id;
  end if;
  return jsonb_build_object('state', v.status, 'name', v.visitor_name, 'day', v.visit_on, 'time', to_char(v.visit_at, 'HH24:MI'),
    'taken', v.closed is not null, 'applied', applied, 'contacts', contacts, 'home', private.home_facts(v.unit_id));
end $$;

-- ok, used, ended, stopped, taken, gone or unknown
create function public.read_invite(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  hash text := private.scramble(p_token);
  i public.invites;
  state text;
begin
  select * into i from public.invites where token_hash = hash;
  if i.id is null then
    return jsonb_build_object('state', case when exists (select from private.closed_links where link_hash = hash) then 'gone' else 'unknown' end);
  end if;
  state := case when i.used_at is not null then 'used' when i.stopped_at is not null then 'stopped' when i.expires_at <= now() then 'ended'
    when not private.is_empty(i.unit_id) then 'taken' else 'ok' end;
  if state <> 'ok' then return jsonb_build_object('state', state); end if;
  return jsonb_build_object('state', state, 'until', (i.expires_at at time zone 'Africa/Dar_es_Salaam')::date,
    'owner', (select o.name from public.units u join public.properties p on p.id = u.property_id join public.profiles o on o.id = p.owner_id where u.id = i.unit_id),
    'room', (select name from public.units where id = i.unit_id), 'home', private.home_facts(i.unit_id));
end $$;

------------------------------------------------------------------- applying

create function private.link_source(p_kind text, p_token text, out source_id uuid, out unit uuid, out property uuid, out problem text)
language plpgsql stable security definer set search_path = '' as $$
declare
  answer jsonb;
begin
  if p_kind = 'visit' then
    select v.id, v.unit_id into source_id, unit from public.viewings v where v.link_hash = private.scramble(p_token);
    answer := public.read_visit(p_token);
    problem := case when answer ->> 'state' = 'accepted' then case when answer ->> 'applied' is not null then 'used' end else 'gone' end;
  elsif p_kind = 'invite' then
    select i.id, i.unit_id into source_id, unit from public.invites i where i.token_hash = private.scramble(p_token);
    answer := public.read_invite(p_token);
    problem := case answer ->> 'state' when 'ok' then null when 'used' then 'used' else 'gone' end;
  else
    problem := 'gone';
  end if;
  if source_id is null then problem := 'gone'; end if;
  select property_id into property from public.units where id = unit;
end $$;

-- Only the app's server, with the secret key. It says which account number belongs to this visit or invite.
-- ready, used (the application is already sent), has account (it was used for something else), gone or many
create function public.reserve_account(p_kind text, p_token text, out state text, out account uuid)
language plpgsql security definer set search_path = '' as $$
declare
  source record;
  place private.account_places;
begin
  perform private.one_line();
  source := private.link_source(p_kind, p_token);
  if source.problem is not null then state := source.problem; return; end if;
  insert into private.account_places (source_id, property_id) values (source.source_id, source.property)
  on conflict (source_id) do update set
    tries = case when account_places.first_try_at < now() - interval '1 day' then 1 else account_places.tries + 1 end,
    first_try_at = case when account_places.first_try_at < now() - interval '1 day' then now() else account_places.first_try_at end
  returning * into place;
  if place.tries > 20 then state := 'many'; return; end if;
  if private.has_home(place.account_id) or exists (select from public.applications where applicant_id = place.account_id)
    or exists (select from public.tenancies where tenant_id = place.account_id) then state := 'has account'; return; end if;
  state := 'ready';
  account := place.account_id;
end $$;

-- As the person who is logged in. All or nothing, and a second time changes nothing.
-- sent, used, gone, price, day, form, owner, has home or already
create function public.send_application(p_kind text, p_token text, p_move_in date, p_people integer, p_rent integer, p_months integer, p_name text, p_phone text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  source record;
  first_day date;
begin
  perform private.one_line();
  if not exists (select from public.profiles where id = me and role = 'tenant') then return 'owner'; end if;
  source := private.link_source(p_kind, p_token);
  if source.problem = 'used' and exists (select from public.applications where source.source_id in (viewing_id, invite_id) and applicant_id = me) then return 'sent'; end if;
  if source.problem is not null then return source.problem; end if;
  if private.has_home(me) then return 'has home'; end if;
  if exists (select from public.applications a join public.units u on u.id = a.unit_id
    where a.applicant_id = me and a.status = 'waiting' and u.property_id = source.property) then return 'already'; end if;
  if p_people is null or p_people not between 1 and 50 or p_move_in is null or p_rent is null or p_months is null then return 'form'; end if;
  if (select (monthly_rent, months_per_payment) from public.units where id = source.unit) is distinct from (p_rent, p_months) then return 'price'; end if;
  select min(private.first_day(r)) into first_day from private.empty_rooms(source.unit) r where p_kind = 'visit' or r = source.unit;
  if p_move_in not between first_day and first_day + 90 then return 'day'; end if;

  -- The details of a new account. Someone who already had one keeps their own, and can add a missing phone number.
  if coalesce(p_phone, '') <> '' then
    if btrim(p_phone) !~ '^\+?[0-9 ]{9,16}$' then return 'form'; end if;
    if exists (select from private.account_places where source_id = source.source_id and account_id = me) then
      if coalesce(length(btrim(p_name)), 0) not between 1 and 100 then return 'form'; end if;
      update public.profiles set name = btrim(p_name) where id = me;
      insert into public.phone_numbers values (me, btrim(p_phone)) on conflict (person_id) do update set phone = excluded.phone;
    else
      insert into public.phone_numbers values (me, btrim(p_phone)) on conflict do nothing;
    end if;
  end if;
  if not exists (select from public.phone_numbers where person_id = me) then return 'form'; end if;

  insert into public.applications (unit_id, applicant_id, viewing_id, invite_id, move_in_on, people, monthly_rent, months_per_payment)
  values (source.unit, me, case when p_kind = 'visit' then source.source_id end, case when p_kind = 'invite' then source.source_id end, p_move_in, p_people, p_rent, p_months);
  update public.invites set used_at = now() where id = source.source_id;
  return 'sent';
end $$;

-- What the person who applied can see, newest first.
create function public.my_applications() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'status', a.status, 'moveIn', a.move_in_on, 'people', a.people,
    'rent', a.monthly_rent, 'months', a.months_per_payment, 'home', private.home_facts(a.unit_id),
    'owner', o.name,
    -- Only true when someone else has it now, not when that move-in was cancelled.
    'someoneElse', a.closed is not distinct from 'taken' and not exists (select from private.empty_rooms(a.unit_id)),
    'otherHome', a.closed is not distinct from 'other home',
    'cancelled', t.cancelled_at is not null) order by a.created_at desc), '[]')
  from public.applications a join public.units u on u.id = a.unit_id join public.properties p on p.id = u.property_id
  join public.profiles o on o.id = p.owner_id left join public.tenancies t on t.application_id = a.id
  where a.applicant_id = (select auth.uid())
$$;

------------------------------------------------------------------- the owner's answers

-- done, answered (another answer is already saved), late (the day has passed) or gone
create function public.answer_visit(p_visit uuid, p_accept boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v public.viewings;
  wanted text := case when p_accept then 'accepted' else 'declined' end;
begin
  perform private.one_line();
  select * into v from public.viewings where id = p_visit and private.owns_unit(unit_id);
  if v.id is null or p_accept is null then return 'gone'; end if;
  if v.status <> 'waiting' then return case when v.status = wanted and v.closed is null then 'done' else 'answered' end; end if;
  if p_accept and v.visit_on < private.today() then return 'late'; end if;
  update public.viewings set status = wanted, answered_at = now() where id = v.id;
  return 'done';
end $$;

create function public.decline_application(p_application uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  a public.applications;
begin
  perform private.one_line();
  select * into a from public.applications where id = p_application and private.owns_unit(unit_id);
  if a.id is null then return 'gone'; end if;
  if a.status <> 'waiting' then return case when a.status = 'declined' and a.closed is null then 'done' else 'answered' end; end if;
  update public.applications set status = 'declined', answered_at = now() where id = a.id;
  return 'done';
end $$;

-- The rooms that this person can get, and if each one is free on the move-in day.
create function public.rooms_for_application(p_application uuid) returns table (id uuid, name text, in_time boolean)
language sql stable security definer set search_path = '' as $$
  select u.id, u.name, private.first_day(u.id) <= a.move_in_on
  from public.applications a cross join lateral private.rooms_for(a) r join public.units u on u.id = r
  where a.id = p_application and private.owns_unit(a.unit_id) order by u.name
$$;

-- The only way to accept someone. Everything here is saved together, or nothing is.
-- done, answered, has home, taken (the home, or this room), late (the move-in day has passed), day (this room is not free yet) or gone
create function public.accept_application(p_application uuid, p_unit uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  a public.applications;
  room public.units;
begin
  perform private.one_line();
  select * into a from public.applications where id = p_application and private.owns_unit(unit_id);
  if a.id is null then return 'gone'; end if;
  if a.status = 'accepted' then
    -- The second tap, or the second phone with the same answer.
    return case when exists (select from public.tenancies where application_id = a.id and unit_id = p_unit and cancelled_at is null) then 'done' else 'answered' end;
  end if;
  if a.status <> 'waiting' then return case when a.closed = 'other home' then 'has home' else 'answered' end; end if;
  if private.has_home(a.applicant_id) then return 'has home'; end if;
  if a.move_in_on < private.today() then return 'late'; end if;
  if p_unit is null or p_unit not in (select private.rooms_for(a)) then return 'taken'; end if;
  if private.first_day(p_unit) > a.move_in_on then return 'day'; end if;

  select * into room from public.units where id = p_unit for update;
  update public.applications set status = 'accepted', answered_at = now() where id = a.id;
  -- The trigger start_tenancy copies the names and takes the home off the public list.
  insert into public.tenancies (unit_id, tenant_id, start_on, end_on, monthly_rent, months_per_payment, application_id, was_listed)
  values (room.id, a.applicant_id, a.move_in_on, (a.move_in_on + interval '1 year')::date - 1, a.monthly_rent, a.months_per_payment, a.id, room.on_public_list);

  -- Everyone who asked for a home in this building that has no room left for them.
  update public.applications o set status = 'declined', closed = 'taken', answered_at = now()
  where o.status = 'waiting' and o.unit_id in (select id from public.units where property_id = room.property_id) and not exists (select private.rooms_for(o));
  update public.viewings v set status = 'declined', closed = 'taken', answered_at = now()
  where v.status = 'waiting' and v.unit_id in (select id from public.units where property_id = room.property_id) and not exists (select private.empty_rooms(v.unit_id));
  -- One person gets one home, also when the other owner is someone else.
  update public.applications o set status = 'declined', closed = 'other home', answered_at = now()
  where o.status = 'waiting' and o.applicant_id = a.applicant_id;
  return 'done';
end $$;

-- done, waiting (answer the payment first), paid, late (the move-in day has passed) or gone
create function public.cancel_move_in(p_tenancy uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  t public.tenancies;
begin
  perform private.one_line();
  select * into t from public.tenancies where id = p_tenancy and private.owns_unit(unit_id) for update;
  if t.id is null then return 'gone'; end if;
  if t.cancelled_at is not null then return 'done'; end if;
  if t.moved_out_on is not null or t.start_on < private.today() then return 'late'; end if;
  if exists (select from public.payments where tenancy_id = t.id and status = 'waiting') then return 'waiting'; end if;
  if exists (select from public.payments where tenancy_id = t.id and status = 'confirmed') then return 'paid'; end if;
  update public.tenancies set cancelled_at = now(), moved_out_on = start_on - 1, move_out_reason = 'The move-in was cancelled' where id = t.id;
  if t.was_listed then
    update public.units set on_public_list = true where id = t.unit_id;
  end if;
  return 'done';
end $$;

-- Makes a new invite and stops the old one that nobody used. Gives the last day, or nothing when the home is not empty or not theirs.
create function public.make_invite(p_unit uuid, p_token text) returns date
language plpgsql security definer set search_path = '' as $$
declare
  ends timestamptz;
begin
  perform private.one_line();
  if not private.is_token(p_token) or not private.owns_unit(p_unit) or not private.is_empty(p_unit) then return null; end if;
  update public.invites set stopped_at = now()
  where unit_id = p_unit and used_at is null and stopped_at is null and token_hash <> private.scramble(p_token);
  insert into public.invites (unit_id, token_hash) values (p_unit, private.scramble(p_token)) on conflict (token_hash) do nothing;
  select expires_at into ends from public.invites where token_hash = private.scramble(p_token) and unit_id = p_unit;
  return (ends at time zone 'Africa/Dar_es_Salaam')::date;
end $$;

------------------------------------------------------------------- who can use these

revoke execute on all functions in schema private from public, anon;
revoke execute on function private.copy_rent(), private.keep_closed_link(), private.check_not_cancelled(), private.scramble(text), private.is_token(text),
  private.phone_key(text), private.one_line(), private.is_empty(uuid), private.first_day(uuid), private.empty_rooms(uuid),
  private.rooms_for(public.applications), private.has_home(uuid), private.home_facts(uuid), private.link_source(text, text) from authenticated;
grant execute on all functions in schema private to service_role;
grant execute on function private.property_is_listed(uuid), private.unit_is_listed(uuid) to anon;
grant execute on function private.applied_to_me(uuid) to authenticated;

revoke execute on function public.ask_visit(text, uuid, text, text, date, time, text), public.reserve_account(text, text), public.read_visit(text), public.read_invite(text),
  public.send_application(text, text, date, integer, integer, integer, text, text), public.my_applications(), public.answer_visit(uuid, boolean),
  public.decline_application(uuid), public.rooms_for_application(uuid), public.accept_application(uuid, uuid), public.cancel_move_in(uuid),
  public.make_invite(uuid, text) from public, anon, authenticated;
grant execute on function public.ask_visit(text, uuid, text, text, date, time, text), public.reserve_account(text, text) to service_role;
grant execute on function public.read_visit(text), public.read_invite(text) to anon, authenticated;
grant execute on function public.send_application(text, text, date, integer, integer, integer, text, text), public.my_applications(), public.answer_visit(uuid, boolean),
  public.decline_application(uuid), public.rooms_for_application(uuid), public.accept_application(uuid, uuid), public.cancel_move_in(uuid),
  public.make_invite(uuid, text) to authenticated;
