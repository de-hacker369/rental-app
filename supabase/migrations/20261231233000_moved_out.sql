-- Moved out, undo for 7 days, old rent, and "Still living here".
-- Works with the app that is already online: that one has no button for any of this, and never asks for cancel_move_in.

------------------------------------------------------------------- what the tenant and the owner can both read later

-- Every "Moved out", and if it was undone. The tenancy itself shows only how things are now.
create table public.move_outs (
  id uuid primary key default gen_random_uuid(),
  tenancy_id uuid not null references public.tenancies on delete restrict,
  moved_out_on date not null,
  reason text not null check (length(btrim(reason)) between 1 and 300),
  -- On the day of the app, like a signature.
  marked_at timestamptz not null default private.app_time(),
  undone_at timestamptz,
  check (undone_at is null or undone_at >= marked_at)
);
create index on public.move_outs (tenancy_id);
create unique index one_open_move_out on public.move_outs (tenancy_id) where undone_at is null;
alter table public.move_outs enable row level security;
create policy "Read your own or your tenants'" on public.move_outs for select to authenticated
using (private.is_tenant_of(tenancy_id) or private.owns_tenancy(tenancy_id));
grant select on public.move_outs to authenticated;
grant select on public.move_outs to service_role;
-- New tables are open to the server by default. Only the functions below write here.
revoke insert, update, delete, truncate on public.move_outs from service_role;

create function private.keep_move_out() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.undone_at is not null or new.undone_at is null or to_jsonb(new) - 'undone_at' is distinct from to_jsonb(old) - 'undone_at' then
    raise exception 'A "Moved out" can only be undone, once' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger keep_move_out before update on public.move_outs for each row execute function private.keep_move_out();
create trigger never_delete before delete on public.move_outs for each row execute function private.never_delete();

------------------------------------------------------------------- the same sums as lib/rent.ts (a test compares them)

-- Confirmed money. A correction replaces the payment that it corrects.
create function private.paid(tenancy uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(p.amount), 0) from public.payments p
  where p.tenancy_id = tenancy and p.status = 'confirmed' and not exists (select from public.payments newer where newer.corrects = p.id)
$$;
-- Empty when no full month is paid.
create function private.paid_until(tenancy uuid) returns date
language sql stable security definer set search_path = '' as $$
  select case when private.paid(t.id) >= t.monthly_rent then (t.start_on + make_interval(months => (private.paid(t.id) / t.monthly_rent)::int))::date - 1 end
  from public.tenancies t where t.id = tenancy
$$;
-- What someone who left still owes: the months that started, less what was paid.
create function private.owed_after_leaving(tenancy uuid) returns bigint
language sql stable security definer set search_path = '' as $$
  select greatest(0, (n + case when (t.start_on + make_interval(months => n))::date <= t.moved_out_on then 1 else 0 end)::bigint * t.monthly_rent - private.paid(t.id))
  from public.tenancies t
  cross join lateral (select (extract(year from t.moved_out_on) - extract(year from t.start_on))::int * 12 + (extract(month from t.moved_out_on) - extract(month from t.start_on))::int as n) months
  where t.id = tenancy and t.cancelled_at is null and t.moved_out_on is not null
$$;

-- yes, no (never marked in the app, or already undone), late (the 7 days are over), taken (the home has or had a new tenant) or has home (the person lives in another one)
create function private.undo_state(tenancy uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select case
      when private.today() > (m.marked_at at time zone 'Africa/Dar_es_Salaam')::date + 7 then 'late'
      when exists (select from public.tenancies n where n.unit_id = t.unit_id and n.id <> t.id and n.cancelled_at is null and n.start_on > t.start_on) then 'taken'
      when private.has_home(t.tenant_id) then 'has home'
      else 'yes' end
    from public.move_outs m join public.tenancies t on t.id = m.tenancy_id
    where t.id = tenancy and m.undone_at is null and t.moved_out_on is not null), 'no')
$$;

------------------------------------------------------------------- rules that hold for everyone, the server too

create or replace function private.change_tenancy() returns trigger
language plpgsql set search_path = '' as $$
declare
  terms constant text[] := '{start_on,end_on,monthly_rent,months_per_payment,contract_version}';
  free constant text[] := '{moved_out_on,move_out_reason,still_living_on,cancelled_at,cancelled_by,signed_at}';
  leaving constant text[] := '{moved_out_on,move_out_reason}';
begin
  -- The second signature sets this once. The sample data signs also for people who already left.
  if new.signed_at is distinct from old.signed_at and (old.signed_at is not null or to_jsonb(new) - 'signed_at' is distinct from to_jsonb(old) - 'signed_at') then
    raise exception 'The day of signing is set once' using errcode = 'check_violation';
  elsif new.signed_at is distinct from old.signed_at then
    return new;
  end if;
  if old.moved_out_on is not null then
    -- Only undo_moved_out writes undone_at, after it checked every rule.
    if new.moved_out_on is null and old.cancelled_at is null and to_jsonb(new) - leaving = to_jsonb(old) - leaving
      and exists (select from public.move_outs where tenancy_id = old.id) and not exists (select from public.move_outs where tenancy_id = old.id and undone_at is null) then
      return new;
    end if;
    raise exception 'This tenancy has ended and cannot be changed' using errcode = 'check_violation';
  end if;
  if to_jsonb(new) - free is distinct from to_jsonb(old) - free then
    -- The rent, the start day and the months: only before both have signed, and only together with a new version of the contract.
    if old.signed_at is not null or new.contract_version <> old.contract_version + 1 or to_jsonb(new) - terms is distinct from to_jsonb(old) - terms then
      raise exception 'Only "Moved out" or "Still living here" can be set on a tenancy' using errcode = 'check_violation';
    end if;
  end if;
  if new.cancelled_at is not null and (old.signed_at is not null and old.start_on < private.today()
    or exists (select from public.payments where tenancy_id = old.id and status <> 'not received')) then
    raise exception 'A move-in is cancelled only before it starts and without payments' using errcode = 'check_violation';
  end if;
  if new.cancelled_at is null and new.moved_out_on > private.today() or new.still_living_on > private.today() then
    raise exception 'The date cannot be in the future' using errcode = 'check_violation';
  end if;
  if new.cancelled_at is null and new.moved_out_on is not null then
    if old.signed_at is null then
      raise exception 'Not signed by both yet, so nobody can move out' using errcode = 'check_violation';
    end if;
    if exists (select from public.payments where tenancy_id = old.id and status = 'waiting') then
      raise exception 'A payment waits for an answer, so answer it before "Moved out"' using errcode = 'check_violation';
    end if;
    -- Paid time is protected.
    if new.moved_out_on < coalesce(private.paid_until(old.id), old.start_on) then
      raise exception 'The home is paid for longer than this day' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;

-- One at a time for each tenancy: "Moved out", undo, a cancel, and every new payment wait for each other.
create or replace function private.check_not_cancelled() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  tenancy public.tenancies;
begin
  select * into tenancy from public.tenancies where id = new.tenancy_id for update;
  if tenancy.cancelled_at is not null then
    raise exception 'This move-in was cancelled' using errcode = 'insufficient_privilege';
  end if;
  -- The sample data and other work without a person can add old payments first.
  if auth.uid() is null then return new; end if;
  if tenancy.signed_at is null then
    raise exception 'Not signed by both yet, so nothing can be paid' using errcode = 'insufficient_privilege';
  end if;
  if new.corrects is null and tenancy.tenant_id = auth.uid() and tenancy.moved_out_on is not null then
    raise exception 'The owner marked "Moved out", so nothing can be sent' using errcode = 'insufficient_privilege';
  end if;
  if new.corrects is null and tenancy.tenant_id <> auth.uid() then
    if tenancy.moved_out_on is null then
      raise exception 'Old rent is only for someone who moved out' using errcode = 'insufficient_privilege';
    end if;
    -- The same record twice is refused by the unique rules, with its own message.
    if new.amount > private.owed_after_leaving(tenancy.id) and not exists (select from public.payments where id = new.id) then
      raise exception 'This is more than what is still owed' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;

-- An answer stays. Only when a tenant stays after all, a planned visit is closed. undo_moved_out does that.
create or replace function private.answer_request() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status <> 'waiting' and not (tg_table_name = 'viewings' and old.status = 'accepted' and new.status = 'declined' and to_jsonb(new) ->> 'closed' = 'staying') then
    raise exception 'This request already has an answer' using errcode = 'check_violation';
  end if;
  return new;
end $$;
alter table public.viewings drop constraint viewings_closed_check, add constraint viewings_closed_check check (closed in ('taken', 'staying'));
alter table public.applications drop constraint applications_closed_check, add constraint applications_closed_check check (closed in ('taken', 'other home', 'staying'));

------------------------------------------------------------------- the owner's three buttons

-- done, already (another phone marked another day or reason), waiting (answer the payment first), day (inside the paid time, or not a day until today), form or gone
create function public.mark_moved_out(p_tenancy uuid, p_day date, p_reason text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  t public.tenancies;
begin
  perform private.one_line();
  select * into t from public.tenancies where id = p_tenancy and private.owns_unit(unit_id) for update;
  if t.id is null or t.cancelled_at is not null or t.signed_at is null then return 'gone'; end if;
  if t.moved_out_on is not null then return case when (t.moved_out_on, t.move_out_reason) = (p_day, btrim(p_reason)) then 'done' else 'already' end; end if;
  if p_day is null or coalesce(length(btrim(p_reason)), 0) not between 1 and 300 then return 'form'; end if;
  if exists (select from public.payments where tenancy_id = t.id and status = 'waiting') then return 'waiting'; end if;
  if p_day > private.today() or p_day < coalesce(private.paid_until(t.id), t.start_on) then return 'day'; end if;
  update public.tenancies set moved_out_on = p_day, move_out_reason = btrim(p_reason) where id = t.id;
  insert into public.move_outs (tenancy_id, moved_out_on, reason) values (t.id, p_day, btrim(p_reason));
  return 'done';
end $$;

-- done, late, taken, has home or gone. The home leaves the public list, and everyone who has no other room left here gets a kind answer.
create function public.undo_moved_out(p_tenancy uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  t public.tenancies;
  state text;
begin
  perform private.one_line();
  select * into t from public.tenancies where id = p_tenancy and private.owns_unit(unit_id) for update;
  if t.id is null then return 'gone'; end if;
  if t.moved_out_on is null then
    -- The second tap, or the second phone.
    return case when exists (select from public.move_outs where tenancy_id = t.id) then 'done' else 'gone' end;
  end if;
  state := private.undo_state(t.id);
  if state <> 'yes' then return case state when 'no' then 'gone' else state end; end if;
  update public.move_outs set undone_at = private.app_time() where tenancy_id = t.id and undone_at is null;
  update public.tenancies set moved_out_on = null, move_out_reason = null where id = t.id;
  update public.units set on_public_list = false where id = t.unit_id and on_public_list;

  update public.applications o set status = 'declined', closed = 'staying', answered_at = now()
  where o.status = 'waiting' and o.unit_id in (select b.id from public.units a join public.units b using (property_id) where a.id = t.unit_id) and not exists (select private.rooms_for(o));
  update public.viewings v set status = 'declined', closed = 'staying', answered_at = now()
  where (v.status = 'waiting' or v.status = 'accepted' and v.visit_on >= private.today())
    and v.unit_id in (select b.id from public.units a join public.units b using (property_id) where a.id = t.unit_id) and not exists (select private.empty_rooms(v.unit_id));
  return 'done';
end $$;

-- "Still living here", after the contract and the paid time have both ended. The app asks again after 30 days. done, early or gone
create function public.still_living_here(p_tenancy uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  t public.tenancies;
begin
  perform private.one_line();
  select * into t from public.tenancies where id = p_tenancy and private.owns_unit(unit_id) for update;
  if t.id is null or t.moved_out_on is not null or t.signed_at is null then return 'gone'; end if;
  if t.end_on >= private.today() or private.paid_until(t.id) >= private.today() then return 'early'; end if;
  update public.tenancies set still_living_on = private.today() where id = t.id;
  return 'done';
end $$;

-- After "Moved out": can it be undone, and for the tenant who left the name of the owner. The phone number only while undo is possible or rent is owed. Never the map.
create function public.after_moving_out(p_tenancy uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when t.tenant_id = auth.uid()
    then jsonb_build_object('undo', case when s.undo = 'yes' then 'yes' else 'no' end, 'owner', o.name,
      'phone', case when s.undo = 'yes' or private.owed_after_leaving(t.id) > 0 then (select phone from public.phone_numbers where person_id = o.id) end)
    else jsonb_build_object('undo', s.undo) end
  from public.tenancies t join public.units u on u.id = t.unit_id join public.properties p on p.id = u.property_id join public.profiles o on o.id = p.owner_id
  cross join lateral (select private.undo_state(t.id) as undo) s
  where t.id = p_tenancy and t.moved_out_on is not null and t.cancelled_at is null and (t.tenant_id = auth.uid() or p.owner_id = auth.uid())
$$;

------------------------------------------------------------------- the kind answer

-- The same as before, and "staying" for someone whose visit closed because the tenant stays.
create or replace function public.read_visit(p_token text) returns jsonb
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
  if applied is null and not is_open and v.closed = 'staying' then
    return jsonb_build_object('state', 'staying', 'name', v.visitor_name, 'place',
      (select p.name from public.units u join public.properties p on p.id = u.property_id where u.id = v.unit_id));
  end if;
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
    'taken', v.closed is not distinct from 'taken', 'applied', applied, 'contacts', contacts, 'home', private.home_facts(v.unit_id));
end $$;

create or replace function public.my_applications() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'status', a.status, 'moveIn', a.move_in_on, 'people', a.people,
    'rent', a.monthly_rent, 'months', a.months_per_payment, 'home', private.home_facts(a.unit_id),
    'owner', o.name,
    -- Only true when someone else has it now, not when that move-in was cancelled.
    'someoneElse', a.closed is not distinct from 'taken' and not exists (select from private.empty_rooms(a.unit_id)),
    'otherHome', a.closed is not distinct from 'other home', 'staying', a.closed is not distinct from 'staying',
    'cancelled', t.cancelled_at is not null, 'cancelledBy', t.cancelled_by, 'tenancyId', t.id,
    'reason', case when t.cancelled_by is not null then t.move_out_reason end) order by a.created_at desc), '[]')
  from public.applications a join public.units u on u.id = a.unit_id join public.properties p on p.id = u.property_id
  join public.profiles o on o.id = p.owner_id left join public.tenancies t on t.application_id = a.id
  where a.applicant_id = (select auth.uid())
$$;

------------------------------------------------------------------- closed: owners wrote these directly until now

drop policy "Owners mark moved out or still living here" on public.tenancies;
revoke update (moved_out_on, move_out_reason, still_living_on) on public.tenancies from authenticated;
-- Only the app before "Sign first, then pay" asked for this one.
drop function public.cancel_move_in(uuid);

------------------------------------------------------------------- who can use these

revoke execute on function private.keep_move_out(), private.paid(uuid), private.paid_until(uuid), private.owed_after_leaving(uuid), private.undo_state(uuid) from public, anon, authenticated;
grant execute on function private.keep_move_out(), private.paid(uuid), private.paid_until(uuid), private.owed_after_leaving(uuid), private.undo_state(uuid) to service_role;
revoke execute on function public.mark_moved_out(uuid, date, text), public.undo_moved_out(uuid), public.still_living_here(uuid), public.after_moving_out(uuid) from public, anon, authenticated;
grant execute on function public.mark_moved_out(uuid, date, text), public.undo_moved_out(uuid), public.still_living_here(uuid), public.after_moving_out(uuid) to authenticated;
