-- Editing a property. Only adds things, so the version of the app that is already online keeps working.

-- Each room has its own first day. Today's rooms keep the day their home was added. Nobody can choose this day.
alter table public.units add column created_at timestamptz not null default now();
update public.units u set created_at = p.created_at from public.properties p where p.id = u.property_id;
revoke insert on public.units from authenticated;
grant insert (id, property_id, name, bedrooms, bathrooms, parking, monthly_rent, months_per_payment, free_from, on_public_list) on public.units to authenticated;

-- The price is agreed with the tenant, so it stays while someone lives there.
create function private.keep_rent_while_rented() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select from public.tenancies where unit_id = new.id and moved_out_on is null) then
    raise exception 'Someone lives here, so the rent stays' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger keep_rent_while_rented before update on public.units for each row
when (old.monthly_rent <> new.monthly_rent or old.months_per_payment <> new.months_per_payment)
execute function private.keep_rent_while_rented();

-- A house and an apartment are rented whole, so they have one unit. "for update" makes two phones wait for each other.
create function private.check_new_unit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  kind text;
  others int;
begin
  select type into kind from public.properties where id = new.property_id for update;
  select count(*) into others from public.units where property_id = new.property_id;
  if others >= (case when kind = 'rooms' then 50 else 1 end) then
    raise exception 'This property cannot have another room' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger check_new_unit before insert on public.units for each row execute function private.check_new_unit();

create function private.keep_type() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'A house or an apartment cannot become rooms, or the other way round' using errcode = 'check_violation';
end $$;
create trigger keep_type before update on public.properties for each row
when ((old.type = 'rooms') <> (new.type = 'rooms')) execute function private.keep_type();

-- Tenancies and costs already refuse this with their foreign keys. This adds the people who wait for an answer, and the last room.
-- When a whole property is deleted, its row is already gone here, so its last room may go too.
create function private.check_unit_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select from public.applications where unit_id = old.id and status in ('waiting', 'accepted')) then
    raise exception 'Someone asked to rent this home' using errcode = 'check_violation';
  end if;
  perform from public.properties where id = old.property_id for update;
  if found and not exists (select from public.units where property_id = old.property_id and id <> old.id) then
    raise exception 'The last room stays' using errcode = 'check_violation';
  end if;
  return old;
end $$;
create trigger check_unit_delete before delete on public.units for each row execute function private.check_unit_delete();

-- The functions below run with the rights of the person who asks, so every access rule still counts.

-- Saves the details and the map link together. False when it is not this person's property, or when it is gone.
create function public.edit_property(property jsonb) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare
  home uuid := (property ->> 'id')::uuid;
begin
  update public.properties set name = property ->> 'name', type = property ->> 'type', area = property ->> 'area',
    water = property ->> 'water', electricity_meter = property ->> 'electricity_meter', security = property ->> 'security'
  where id = home and owner_id = (select auth.uid());
  if not found then
    return false;
  end if;
  insert into public.property_locations (property_id, google_maps_link) values (home, property ->> 'google_maps_link')
  on conflict (property_id) do update set google_maps_link = excluded.google_maps_link;
  update public.units set name = case property ->> 'type' when 'house' then 'Whole house' else 'Whole apartment' end
  where property_id = home and name in ('Whole house', 'Whole apartment') and property ->> 'type' <> 'rooms';
  return true;
end $$;

-- Saves which photos a property has, and their order. Photos of one room only are left alone.
create function public.save_photos(property uuid, photo_paths text[]) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  perform from public.properties where id = property and owner_id = (select auth.uid()) for update;
  if not found then
    return false;
  end if;
  if cardinality(photo_paths) > 12 then
    raise exception 'At most 12 photos' using errcode = 'check_violation';
  end if;
  if exists (
    select from unnest(photo_paths) as p (path)
    where not exists (select from public.photos f where f.property_id = property and f.path = p.path)
      and not exists (select from storage.objects o where o.bucket_id = 'house-photos' and o.name = p.path)
  ) then
    raise exception 'A photo is missing' using errcode = 'foreign_key_violation';
  end if;
  delete from public.photos where property_id = property and unit_id is null and path <> all (photo_paths);
  update public.photos f set position = p.position
  from unnest(photo_paths) with ordinality as p (path, position)
  where f.property_id = property and f.unit_id is null and f.path = p.path;
  insert into public.photos (property_id, path, position)
  select property, p.path, p.position from unnest(photo_paths) with ordinality as p (path, position)
  where not exists (select from public.photos f where f.property_id = property and f.unit_id is null and f.path = p.path);
  return true;
end $$;

-- Deletes a home without records. Its folder goes back to the owner, so the app can still take its photos away.
create function public.delete_property(property uuid) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.properties where id = property and owner_id = (select auth.uid());
  if not found then
    return false;
  end if;
  insert into public.photo_folders (id) values (property);
  return true;
end $$;

revoke execute on function public.edit_property(jsonb), public.save_photos(uuid, text[]), public.delete_property(uuid) from public, anon;
grant execute on function public.edit_property(jsonb), public.save_photos(uuid, text[]), public.delete_property(uuid) to authenticated;
revoke execute on function private.keep_rent_while_rented(), private.check_new_unit(), private.keep_type(), private.check_unit_delete() from public, anon, authenticated;
