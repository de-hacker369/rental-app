-- The tables, and who can read or change each one.
-- Row level security picks the rows. Grants pick the columns and actions.
-- Helper functions live in "private", which the public API cannot reach.

create extension if not exists btree_gist with schema extensions;
create schema private;
revoke all on schema private from public;

-- Nothing new is open to visitors or logged in people unless it is granted below.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema private revoke execute on functions from public;

create function private.today() returns date
language sql stable set search_path = ''
return (now() at time zone 'Africa/Dar_es_Salaam')::date;

------------------------------------------------------------------- tables

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 100),
  role text not null default 'tenant' check (role in ('owner', 'tenant'))
);

create table public.phone_numbers (
  person_id uuid primary key references public.profiles (id) on delete cascade,
  phone text not null check (phone ~ '^\+?[0-9 ]{9,16}$')
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  name text not null check (length(btrim(name)) between 1 and 100),
  type text not null check (type in ('house', 'apartment', 'rooms')),
  area text not null check (length(btrim(area)) between 1 and 100),
  water text check (length(water) <= 200),
  electricity_meter text check (electricity_meter in ('own', 'shared')),
  security text check (length(security) <= 200),
  created_at timestamptz not null default now()
);
create index on public.properties (owner_id);

create table public.property_locations (
  property_id uuid primary key references public.properties (id) on delete cascade,
  google_maps_link text not null check (google_maps_link ~ '^https://(www\.google\.com/maps|maps\.google\.com|maps\.app\.goo\.gl|goo\.gl/maps)[/?]')
);

create table public.units (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 100),
  bedrooms integer not null default 1 check (bedrooms between 0 and 50),
  bathrooms integer not null default 1 check (bathrooms between 0 and 50),
  parking boolean not null default false,
  monthly_rent integer not null check (monthly_rent between 1 and 1000000000),
  months_per_payment integer not null check (months_per_payment in (1, 3, 6, 12)),
  free_from date,
  on_public_list boolean not null default false,
  unique (id, property_id),
  unique (property_id, name)
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  unit_id uuid,
  -- A file in the house-photos bucket, or /photos/... for the sample photos in the app.
  path text not null check (length(path) between 1 and 300),
  caption text not null default '' check (length(caption) <= 100),
  position integer not null default 0,
  foreign key (unit_id, property_id) references public.units (id, property_id) on delete cascade
);
create index on public.photos (property_id);
create index on public.photos (unit_id, property_id);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units (id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, unit_id)
);
create index on public.invites (unit_id);

create table public.viewings (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units (id) on delete cascade,
  visitor_name text not null check (length(btrim(visitor_name)) between 1 and 100),
  visitor_phone text not null check (visitor_phone ~ '^\+?[0-9 ]{9,16}$'),
  visit_on date not null,
  visit_at time not null,
  status text not null default 'waiting' check (status in ('waiting', 'accepted', 'declined')),
  link_hash text not null unique check (link_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  unique (id, unit_id)
);
create index on public.viewings (unit_id);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units (id) on delete cascade,
  applicant_id uuid not null references public.profiles (id) on delete cascade,
  viewing_id uuid,
  invite_id uuid,
  move_in_on date not null,
  people integer not null check (people between 1 and 50),
  status text not null default 'waiting' check (status in ('waiting', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  check (num_nonnulls(viewing_id, invite_id) = 1),
  foreign key (viewing_id, unit_id) references public.viewings (id, unit_id) on delete cascade,
  foreign key (invite_id, unit_id) references public.invites (id, unit_id) on delete cascade
);
create index on public.applications (unit_id);
create index on public.applications (applicant_id);
create index on public.applications (viewing_id, unit_id);
create index on public.applications (invite_id, unit_id);

create table public.tenancies (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units (id) on delete restrict,
  tenant_id uuid not null references public.profiles (id) on delete restrict,
  -- Copied when the tenancy is made, so old receipts keep the right names.
  home_name text not null,
  unit_name text not null,
  start_on date not null,
  end_on date not null check (end_on > start_on),
  monthly_rent integer not null check (monthly_rent between 1 and 1000000000),
  months_per_payment integer not null check (months_per_payment in (1, 3, 6, 12)),
  -- Empty means the tenant still lives here, even after end_on.
  moved_out_on date check (moved_out_on >= start_on),
  move_out_reason text,
  still_living_on date,
  created_at timestamptz not null default now(),
  check (case when moved_out_on is null then move_out_reason is null
              else coalesce(length(btrim(move_out_reason)), 0) between 1 and 500 end),
  -- Two tenancies of one unit can never overlap, so a unit has one current tenant at most.
  constraint one_tenancy_at_a_time exclude using gist (
    unit_id with =, daterange(start_on, coalesce(moved_out_on, 'infinity'::date), '[]') with &&
  )
);
create index on public.tenancies (unit_id);
create index on public.tenancies (tenant_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  tenancy_id uuid not null references public.tenancies (id) on delete restrict,
  amount integer not null,
  method text not null check (method in ('M-Pesa', 'Airtel', 'Bank', 'Cash')),
  reference text check (length(reference) <= 100),
  paid_on date not null,
  receipt_path text,
  status text not null default 'waiting' check (status in ('waiting', 'confirmed', 'not received')),
  reason text check (length(reason) <= 500),
  -- One correction for each record. To correct again, correct the newest record.
  corrects uuid unique check (corrects <> id),
  recorded_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  unique (id, tenancy_id),
  -- A correction must belong to the same tenancy.
  foreign key (corrects, tenancy_id) references public.payments (id, tenancy_id) on delete restrict,
  check (amount between case when corrects is null then 1 else 0 end and 1000000000),
  check (corrects is null or status = 'confirmed'),
  constraint payment_needs_reference check (method = 'Cash' or coalesce(length(btrim(reference)), 0) > 0),
  constraint payment_needs_reason check (
    case when status = 'not received' or corrects is not null
         then coalesce(length(btrim(reason)), 0) > 0 else reason is null end),
  check (receipt_path is null or receipt_path like tenancy_id::text || '/%')
);
create index on public.payments (tenancy_id);
create index on public.payments (corrects, tenancy_id);
create index on public.payments (recorded_by);
create unique index one_waiting_payment on public.payments (tenancy_id) where status = 'waiting';

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  tenancy_id uuid not null unique references public.tenancies (id) on delete restrict,
  terms jsonb not null,
  created_at timestamptz not null default now()
);

create table public.signatures (
  contract_id uuid not null references public.contracts (id) on delete restrict,
  signer_id uuid not null references public.profiles (id) on delete restrict,
  signed_at timestamptz not null default now(),
  primary key (contract_id, signer_id)
);
create index on public.signatures (signer_id);

create table public.costs (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete restrict,
  unit_id uuid,
  type text not null check (type in ('repairs', 'water', 'electricity', 'security', 'cleaning', 'tax', 'other')),
  amount integer not null check (amount between 1 and 1000000000),
  spent_on date not null,
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  foreign key (unit_id, property_id) references public.units (id, property_id) on delete restrict
);
create index on public.costs (property_id);
create index on public.costs (unit_id, property_id);

------------------------------------------------------------------- who is asking

-- These run with full rights so a rule can look in a table the person cannot read.
-- Each one answers only yes or no, and only about the person who is asking.

create function private.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.profiles where id = (select auth.uid()) and role = 'owner')
$$;

create function private.owns_property(property uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.properties where id = property and owner_id = (select auth.uid()))
$$;

create function private.owns_unit(unit uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.units u where u.id = unit and private.owns_property(u.property_id))
$$;

create function private.owns_tenancy(tenancy uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.tenancies t where t.id = tenancy and private.owns_unit(t.unit_id))
$$;

create function private.is_tenant_of(tenancy uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.tenancies where id = tenancy and tenant_id = (select auth.uid()))
$$;

create function private.lives_in_tenancy(tenancy uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.tenancies
    where id = tenancy and tenant_id = (select auth.uid()) and moved_out_on is null)
$$;

create function private.lives_in_unit(unit uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.tenancies
    where unit_id = unit and tenant_id = (select auth.uid()) and moved_out_on is null)
$$;

create function private.lives_in_property(property uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.units u where u.property_id = property and private.lives_in_unit(u.id))
$$;

create function private.has_moved_out(tenancy uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.tenancies
    where id = tenancy and moved_out_on is not null and private.owns_tenancy(id))
$$;

create function private.property_is_listed(property uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.units where property_id = property and on_public_list)
$$;

create function private.unit_is_listed(unit uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.units where id = unit and on_public_list)
$$;

-- The owner sees his tenants, past and present, and people whose application is open or accepted.
create function private.is_my_tenant_or_applicant(person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.tenancies where tenant_id = person and private.owns_unit(unit_id))
      or exists (select from public.applications
                 where applicant_id = person and status <> 'declined' and private.owns_unit(unit_id))
$$;

create function private.is_my_landlord(person uuid, only_if_living_there boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.tenancies t
    join public.units u on u.id = t.unit_id
    join public.properties p on p.id = u.property_id
    where t.tenant_id = (select auth.uid()) and p.owner_id = person
      and (t.moved_out_on is null or not only_if_living_there))
$$;

create function private.is_party_to_contract(contract uuid, only_if_living_there boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.contracts c where c.id = contract and (
    private.owns_tenancy(c.tenancy_id)
    or case when only_if_living_there then private.lives_in_tenancy(c.tenancy_id)
            else private.is_tenant_of(c.tenancy_id) end))
$$;

-- Files are kept in a folder named after the property or the tenancy.
create function private.owns_photo_folder(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.properties
    where id::text = split_part(path, '/', 1) and owner_id = (select auth.uid()))
$$;

create function private.can_read_receipt(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.tenancies
    where id::text = split_part(path, '/', 1) and (tenant_id = (select auth.uid()) or private.owns_unit(unit_id)))
$$;

create function private.can_add_receipt(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.tenancies
    where id::text = split_part(path, '/', 1) and tenant_id = (select auth.uid()) and moved_out_on is null)
$$;

------------------------------------------------------------------- rules that hold for everyone, the server too

-- Everyone who signs up is a tenant. A role sent by the person is ignored.
create function private.make_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(nullif(btrim(left(new.raw_user_meta_data ->> 'name', 100)), ''), 'New person'));
  return new;
end $$;
create trigger make_profile after insert on auth.users
for each row execute function private.make_profile();

create function private.never_delete() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Records in % are never deleted', tg_table_name using errcode = 'restrict_violation';
end $$;
create trigger never_delete before delete on public.tenancies for each row execute function private.never_delete();
create trigger never_delete before delete on public.payments for each row execute function private.never_delete();
create trigger never_delete before delete on public.contracts for each row execute function private.never_delete();
create trigger never_delete before delete on public.signatures for each row execute function private.never_delete();

create function private.check_unit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.on_public_list and exists (
    select from public.tenancies where unit_id = new.id and moved_out_on is null
  ) then
    raise exception 'Someone lives here, so it cannot go on the public list' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger check_unit before insert or update on public.units
for each row execute function private.check_unit();

create function private.start_tenancy() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select p.name, u.name into new.home_name, new.unit_name
  from public.units u join public.properties p on p.id = u.property_id where u.id = new.unit_id;
  if new.moved_out_on is null then
    update public.units set on_public_list = false where id = new.unit_id and on_public_list;
  end if;
  return new;
end $$;
create trigger start_tenancy before insert on public.tenancies
for each row execute function private.start_tenancy();

create function private.change_tenancy() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.moved_out_on is not null then
    raise exception 'This tenancy has ended and cannot be changed' using errcode = 'check_violation';
  end if;
  if (to_jsonb(new) - '{moved_out_on,move_out_reason,still_living_on}'::text[])
     is distinct from (to_jsonb(old) - '{moved_out_on,move_out_reason,still_living_on}'::text[]) then
    raise exception 'Only "Moved out" or "Still living here" can be set on a tenancy' using errcode = 'check_violation';
  end if;
  if new.moved_out_on > private.today() or new.still_living_on > private.today() then
    raise exception 'The date cannot be in the future' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger change_tenancy before update on public.tenancies
for each row execute function private.change_tenancy();

create function private.add_payment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  original public.payments;
begin
  if new.corrects is not null then
    select * into original from public.payments where id = new.corrects and tenancy_id = new.tenancy_id;
    if original.id is null then
      raise exception 'A correction must belong to the same tenancy' using errcode = 'check_violation';
    end if;
    if original.status <> 'confirmed' then
      raise exception 'Only a confirmed payment can be corrected' using errcode = 'check_violation';
    end if;
    if exists (select from public.payments where corrects = new.corrects) then
      raise exception 'Already corrected. Correct the newest record' using errcode = 'unique_violation';
    end if;
    -- A correction changes the amount only.
    new.method := original.method;
    new.reference := original.reference;
    new.paid_on := original.paid_on;
    new.receipt_path := null;
    new.status := 'confirmed';
  end if;

  -- The database decides these, not the person. The policy then checks who is allowed.
  if caller is not null then
    new.recorded_by := caller;
    new.created_at := now();
    new.answered_at := null;
    if new.corrects is null then
      new.status := case when private.is_tenant_of(new.tenancy_id) then 'waiting' else 'confirmed' end;
    end if;
  end if;

  if new.paid_on > private.today() then
    raise exception 'The date paid cannot be in the future' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger add_payment before insert on public.payments
for each row execute function private.add_payment();

create function private.answer_payment() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (to_jsonb(new) - '{status,reason,answered_at}'::text[])
     is distinct from (to_jsonb(old) - '{status,reason,answered_at}'::text[]) then
    raise exception 'A sent payment cannot be changed' using errcode = 'check_violation';
  end if;
  if old.status <> 'waiting' or new.status = 'waiting' then
    raise exception 'A payment is answered once, with confirmed or not received' using errcode = 'check_violation';
  end if;
  new.answered_at := now();
  return new;
end $$;
create trigger answer_payment before update on public.payments
for each row execute function private.answer_payment();

-- Viewings and applications are answered once.
create function private.answer_request() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status <> 'waiting' then
    raise exception 'This request already has an answer' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger answer_request before update of status on public.viewings
for each row execute function private.answer_request();
create trigger answer_request before update of status on public.applications
for each row execute function private.answer_request();

-- The first signature locks the contract, so nobody can change it after the other side signed.
create function private.change_contract() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.tenancy_id <> old.tenancy_id or exists (select from public.signatures where contract_id = old.id) then
    raise exception 'A signed contract cannot be changed' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger change_contract before update on public.contracts
for each row execute function private.change_contract();

create function private.sign_contract() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    raise exception 'A signature cannot be changed' using errcode = 'check_violation';
  end if;
  -- Wait for any change to the contract that is being saved at this moment.
  perform from public.contracts where id = new.contract_id for share;
  return new;
end $$;
create trigger sign_contract before insert or update on public.signatures
for each row execute function private.sign_contract();

------------------------------------------------------------------- row level security

alter table public.profiles enable row level security;
alter table public.phone_numbers enable row level security;
alter table public.properties enable row level security;
alter table public.property_locations enable row level security;
alter table public.units enable row level security;
alter table public.photos enable row level security;
alter table public.invites enable row level security;
alter table public.viewings enable row level security;
alter table public.applications enable row level security;
alter table public.tenancies enable row level security;
alter table public.payments enable row level security;
alter table public.contracts enable row level security;
alter table public.signatures enable row level security;
alter table public.costs enable row level security;

create policy "Read yourself, your owner or your tenants" on public.profiles for select to authenticated
using (id = (select auth.uid()) or private.is_my_tenant_or_applicant(id) or private.is_my_landlord(id, false));
create policy "Change your own name" on public.profiles for update to authenticated
using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Read your own, your tenants' or your current owner's" on public.phone_numbers for select to authenticated
using (person_id = (select auth.uid()) or private.is_my_tenant_or_applicant(person_id) or private.is_my_landlord(person_id, true));
create policy "Add your own" on public.phone_numbers for insert to authenticated
with check (person_id = (select auth.uid()));
create policy "Change your own" on public.phone_numbers for update to authenticated
using (person_id = (select auth.uid())) with check (person_id = (select auth.uid()));

create policy "Visitors read listed homes" on public.properties for select to anon
using (private.property_is_listed(id));
create policy "Read your own, where you live, or listed homes" on public.properties for select to authenticated
using (owner_id = (select auth.uid()) or private.lives_in_property(id) or private.property_is_listed(id));
create policy "Owners add their own" on public.properties for insert to authenticated
with check (owner_id = (select auth.uid()) and private.is_owner());
create policy "Owners change their own" on public.properties for update to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Owners delete their own" on public.properties for delete to authenticated
using (owner_id = (select auth.uid()));

create policy "Read your own or where you live" on public.property_locations for select to authenticated
using (private.owns_property(property_id) or private.lives_in_property(property_id));
create policy "Owners add" on public.property_locations for insert to authenticated
with check (private.owns_property(property_id));
create policy "Owners change" on public.property_locations for update to authenticated
using (private.owns_property(property_id)) with check (private.owns_property(property_id));
create policy "Owners delete" on public.property_locations for delete to authenticated
using (private.owns_property(property_id));

create policy "Visitors read listed units" on public.units for select to anon
using (on_public_list);
create policy "Read your own, where you live, or listed units" on public.units for select to authenticated
using (on_public_list or private.owns_property(property_id) or private.lives_in_unit(id));
create policy "Owners add" on public.units for insert to authenticated
with check (private.owns_property(property_id));
create policy "Owners change" on public.units for update to authenticated
using (private.owns_property(property_id)) with check (private.owns_property(property_id));
create policy "Owners delete" on public.units for delete to authenticated
using (private.owns_property(property_id));

create policy "Visitors read photos of listed homes" on public.photos for select to anon
using (case when unit_id is null then private.property_is_listed(property_id) else private.unit_is_listed(unit_id) end);
create policy "Read photos of your own, where you live, or listed homes" on public.photos for select to authenticated
using (private.owns_property(property_id) or case when unit_id is null
  then private.lives_in_property(property_id) or private.property_is_listed(property_id)
  else private.lives_in_unit(unit_id) or private.unit_is_listed(unit_id) end);
create policy "Owners add" on public.photos for insert to authenticated
with check (private.owns_property(property_id));
create policy "Owners change" on public.photos for update to authenticated
using (private.owns_property(property_id)) with check (private.owns_property(property_id));
create policy "Owners delete" on public.photos for delete to authenticated
using (private.owns_property(property_id));

create policy "Owners read" on public.invites for select to authenticated using (private.owns_unit(unit_id));
create policy "Owners add" on public.invites for insert to authenticated with check (private.owns_unit(unit_id));
create policy "Owners cancel unused invites" on public.invites for delete to authenticated
using (private.owns_unit(unit_id) and used_at is null);

create policy "Owners read" on public.viewings for select to authenticated using (private.owns_unit(unit_id));
create policy "Owners answer" on public.viewings for update to authenticated
using (private.owns_unit(unit_id)) with check (private.owns_unit(unit_id));

create policy "Read your own or those for your homes" on public.applications for select to authenticated
using (applicant_id = (select auth.uid()) or private.owns_unit(unit_id));
create policy "Owners answer" on public.applications for update to authenticated
using (private.owns_unit(unit_id)) with check (private.owns_unit(unit_id));

create policy "Read your own or those in your homes" on public.tenancies for select to authenticated
using (tenant_id = (select auth.uid()) or private.owns_unit(unit_id));
create policy "Owners mark moved out or still living here" on public.tenancies for update to authenticated
using (private.owns_unit(unit_id)) with check (private.owns_unit(unit_id));

create policy "Read your own or your tenants'" on public.payments for select to authenticated
using (private.is_tenant_of(tenancy_id) or private.owns_tenancy(tenancy_id));
create policy "Tenants send, owners correct or record old rent" on public.payments for insert to authenticated
with check (
  (corrects is null and status = 'waiting' and private.lives_in_tenancy(tenancy_id))
  or (private.owns_tenancy(tenancy_id) and status = 'confirmed'
      and (corrects is not null or private.has_moved_out(tenancy_id))));
create policy "Owners answer" on public.payments for update to authenticated
using (private.owns_tenancy(tenancy_id)) with check (private.owns_tenancy(tenancy_id));

create policy "Both sides read" on public.contracts for select to authenticated
using (private.is_tenant_of(tenancy_id) or private.owns_tenancy(tenancy_id));
create policy "Owners prepare" on public.contracts for insert to authenticated
with check (private.owns_tenancy(tenancy_id));
create policy "Owners change before signing" on public.contracts for update to authenticated
using (private.owns_tenancy(tenancy_id)) with check (private.owns_tenancy(tenancy_id));

create policy "Both sides read" on public.signatures for select to authenticated
using (private.is_party_to_contract(contract_id, false));
create policy "Sign for yourself" on public.signatures for insert to authenticated
with check (signer_id = (select auth.uid()) and private.is_party_to_contract(contract_id, true));

create policy "Only the owner reads" on public.costs for select to authenticated
using (private.owns_property(property_id));
create policy "Only the owner adds" on public.costs for insert to authenticated
with check (private.owns_property(property_id));
create policy "Only the owner changes" on public.costs for update to authenticated
using (private.owns_property(property_id)) with check (private.owns_property(property_id));
create policy "Only the owner deletes" on public.costs for delete to authenticated
using (private.owns_property(property_id));

------------------------------------------------------------------- grants

revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;

-- Visitors: homes on the public list only, and never the owner's id.
grant select (id, name, type, area, water, electricity_meter, security) on public.properties to anon;
grant select (id, property_id, name, bedrooms, bathrooms, parking, monthly_rent, months_per_payment, free_from, on_public_list) on public.units to anon;
grant select on public.photos to anon;

grant select, update (name) on public.profiles to authenticated;
grant select, insert, update (phone) on public.phone_numbers to authenticated;
grant select, insert (name, type, area, water, electricity_meter, security), delete,
  update (name, type, area, water, electricity_meter, security) on public.properties to authenticated;
grant select, insert, update (google_maps_link), delete on public.property_locations to authenticated;
grant select, insert, delete,
  update (name, bedrooms, bathrooms, parking, monthly_rent, months_per_payment, free_from, on_public_list) on public.units to authenticated;
grant select, insert, update (caption, position), delete on public.photos to authenticated;
-- The hashes of private links stay hidden, also from the owner.
grant select (id, unit_id, expires_at, used_at, created_at), insert (unit_id, token_hash), delete on public.invites to authenticated;
grant select (id, unit_id, visitor_name, visitor_phone, visit_on, visit_at, status, created_at), update (status) on public.viewings to authenticated;
grant select, update (status) on public.applications to authenticated;
grant select, update (moved_out_on, move_out_reason, still_living_on) on public.tenancies to authenticated;
grant select, update (status, reason),
  insert (tenancy_id, amount, method, reference, paid_on, receipt_path, reason, corrects) on public.payments to authenticated;
grant select, insert (tenancy_id, terms), update (terms) on public.contracts to authenticated;
grant select, insert (contract_id, signer_id) on public.signatures to authenticated;
grant select, insert (property_id, unit_id, type, amount, spent_on, note), delete,
  update (property_id, unit_id, type, amount, spent_on, note) on public.costs to authenticated;

grant usage on schema private to anon, authenticated, service_role;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on all functions in schema private to service_role;
grant execute on function private.property_is_listed(uuid), private.unit_is_listed(uuid) to anon, authenticated;
grant execute on function private.is_owner(), private.owns_property(uuid), private.owns_unit(uuid),
  private.owns_tenancy(uuid), private.is_tenant_of(uuid), private.lives_in_tenancy(uuid), private.lives_in_unit(uuid),
  private.lives_in_property(uuid), private.has_moved_out(uuid), private.is_my_tenant_or_applicant(uuid),
  private.is_my_landlord(uuid, boolean), private.is_party_to_contract(uuid, boolean), private.owns_photo_folder(text),
  private.can_read_receipt(text), private.can_add_receipt(text), private.today() to authenticated;

------------------------------------------------------------------- files

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('house-photos', 'house-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('receipts', 'receipts', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

-- Anyone can open a house photo by its address. Only its owner can list, add or delete.
create policy "Owners list their house photos" on storage.objects for select to authenticated
using (bucket_id = 'house-photos' and private.owns_photo_folder(name));
create policy "Owners add house photos" on storage.objects for insert to authenticated
with check (bucket_id = 'house-photos' and private.owns_photo_folder(name));
create policy "Owners delete house photos" on storage.objects for delete to authenticated
using (bucket_id = 'house-photos' and private.owns_photo_folder(name));

-- A receipt photo cannot be replaced or deleted.
create policy "The tenant and the owner read receipts" on storage.objects for select to authenticated
using (bucket_id = 'receipts' and private.can_read_receipt(name));
create policy "Current tenants add receipts" on storage.objects for insert to authenticated
with check (bucket_id = 'receipts' and private.can_add_receipt(name));
