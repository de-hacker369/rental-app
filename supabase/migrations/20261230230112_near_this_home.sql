-- "Near this home": five ticks that the owner can set. Only adds things, so the version of the app that is already online keeps working.

alter table public.properties add column near text[] not null default '{}'
  constraint near_is_known check (near <@ array['bus stop', 'shops', 'school', 'hospital', 'tarmac road'] and cardinality(near) <= 5);
grant select (near) on public.properties to anon;
grant insert (near), update (near) on public.properties to authenticated;

-- The same functions as before, with the ticks. The older app does not send them: a new home then has none, and an old one keeps its own.
create or replace function public.add_property(property jsonb, rooms jsonb, photo_paths text[]) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  new_id uuid := (property ->> 'id')::uuid;
begin
  if jsonb_array_length(rooms) not between 1 and 50 or cardinality(photo_paths) > 12 then
    raise exception 'A property has 1 to 50 rooms and at most 12 photos' using errcode = 'check_violation';
  end if;

  insert into public.properties (id, name, type, area, water, electricity_meter, security, near)
  values (new_id, property ->> 'name', property ->> 'type', property ->> 'area',
          property ->> 'water', property ->> 'electricity_meter', property ->> 'security',
          array(select jsonb_array_elements_text(coalesce(property -> 'near', '[]'))));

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

create or replace function public.edit_property(property jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  home uuid := (property ->> 'id')::uuid;
begin
  update public.properties p set name = property ->> 'name', type = property ->> 'type', area = property ->> 'area',
    water = property ->> 'water', electricity_meter = property ->> 'electricity_meter', security = property ->> 'security',
    near = case when property ? 'near' then array(select jsonb_array_elements_text(property -> 'near')) else p.near end
  where p.id = home and p.owner_id = (select auth.uid());
  if not found then
    return false;
  end if;
  insert into public.property_locations (property_id, google_maps_link) values (home, property ->> 'google_maps_link')
  on conflict (property_id) do update set google_maps_link = excluded.google_maps_link;
  update public.units set name = case property ->> 'type' when 'house' then 'Whole house' else 'Whole apartment' end
  where property_id = home and name in ('Whole house', 'Whole apartment') and property ->> 'type' <> 'rooms';
  return true;
end $$;
