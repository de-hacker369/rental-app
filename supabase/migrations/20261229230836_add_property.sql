-- Adding a property in one go: everything is saved, or nothing is.

-- Photos upload before the property is saved. This keeps their folder for the owner who started it.
-- The folder's id becomes the property's id.
create table public.photo_folders (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index on public.photo_folders (owner_id);
alter table public.photo_folders enable row level security;

-- They answer only yes or no. Without them, an owner could take the id, and so the photos, of someone else's home.
create function private.property_exists(property uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.properties where id = property)
$$;

create function private.is_folder_of_other(folder uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.photo_folders where id = folder and owner_id <> (select auth.uid()))
$$;

create or replace function private.owns_photo_folder(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.properties
    where id::text = split_part(path, '/', 1) and owner_id = (select auth.uid()))
  or exists (select from public.photo_folders
    where id::text = split_part(path, '/', 1) and owner_id = (select auth.uid()))
$$;

create policy "Owners read their own" on public.photo_folders for select to authenticated
using (owner_id = (select auth.uid()));
create policy "Owners start their own" on public.photo_folders for insert to authenticated
with check (owner_id = (select auth.uid()) and private.is_owner() and not private.property_exists(id));
create policy "Owners clear their own" on public.photo_folders for delete to authenticated
using (owner_id = (select auth.uid()));

revoke all on public.photo_folders from anon, authenticated;
grant select, insert (id), delete on public.photo_folders to authenticated;
grant select, insert, update, delete on public.photo_folders to service_role;

drop policy "Owners add their own" on public.properties;
create policy "Owners add their own" on public.properties for insert to authenticated
with check (owner_id = (select auth.uid()) and private.is_owner() and not private.is_folder_of_other(id));
grant insert (id) on public.properties to authenticated;

-- A photo is one of our samples or a file in the property's own folder, never an address of another website.
alter table public.photos add constraint photo_in_own_folder
check (path ~ '^/photos/[a-z0-9-]+\.jpg$' or path ~ ('^' || property_id::text || '/[0-9a-f-]{36}\.jpg$'));

-- Runs with the rights of the person who asks, so every rule above and in the first migration still counts.
create function public.add_property(property jsonb, rooms jsonb, photo_paths text[]) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  new_id uuid := (property ->> 'id')::uuid;
begin
  if jsonb_array_length(rooms) not between 1 and 50 or cardinality(photo_paths) > 12 then
    raise exception 'A property has 1 to 50 rooms and at most 12 photos' using errcode = 'check_violation';
  end if;

  insert into public.properties (id, name, type, area, water, electricity_meter, security)
  values (new_id, property ->> 'name', property ->> 'type', property ->> 'area',
          property ->> 'water', property ->> 'electricity_meter', property ->> 'security');

  insert into public.property_locations (property_id, google_maps_link) values (new_id, property ->> 'google_maps_link');

  insert into public.units (property_id, name, bedrooms, bathrooms, parking, monthly_rent, months_per_payment, free_from, on_public_list)
  select new_id, room.name, room.bedrooms, room.bathrooms, room.parking, room.monthly_rent, room.months_per_payment, room.free_from, room.on_public_list
  from jsonb_to_recordset(rooms) as room (name text, bedrooms integer, bathrooms integer, parking boolean,
    monthly_rent integer, months_per_payment integer, free_from date, on_public_list boolean);

  if exists (
    select from unnest(photo_paths) as p (path)
    where not exists (select from storage.objects o where o.bucket_id = 'house-photos' and o.name = p.path)
  ) then
    raise exception 'A photo is missing' using errcode = 'foreign_key_violation';
  end if;
  insert into public.photos (property_id, path, position)
  select new_id, p.path, p.position from unnest(photo_paths) with ordinality as p (path, position);

  delete from public.photo_folders where id = new_id;
  return new_id;
end $$;

revoke execute on function public.add_property(jsonb, jsonb, text[]) from public, anon;
grant execute on function public.add_property(jsonb, jsonb, text[]) to authenticated;
revoke execute on function private.property_exists(uuid), private.is_folder_of_other(uuid) from public, anon;
grant execute on function private.property_exists(uuid), private.is_folder_of_other(uuid) to authenticated, service_role;
