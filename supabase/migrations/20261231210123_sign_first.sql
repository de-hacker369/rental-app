-- Sign first, then pay. One tenancy keeps all versions of its contract, and only the newest one can be signed.
-- Works with the app that is already online: that one never signs, changes or writes a contract.
-- Its "Cancel this move-in" still works until both have signed.

------------------------------------------------------------------- new columns

-- Only the link from contracts to tenancies counts as unique per version now.
alter table public.contracts add column version integer not null default 1 check (version > 0);
alter table public.contracts add constraint one_of_each_version unique (tenancy_id, version);
alter table public.contracts drop constraint contracts_tenancy_id_key;

-- signed_at: the moment of the second signature. Empty means that nothing counts yet: no rent, no payments.
-- contract_version: the newest version. The tenant can read this number also when the owner has not signed that version yet.
-- cancelled_by is a word, not a person, because a second link to profiles would make "the tenant of a tenancy" unclear for the app.
alter table public.tenancies add column signed_at timestamptz,
  add column contract_version integer not null default 1 check (contract_version > 0),
  add column cancelled_by text check (cancelled_by in ('owner', 'tenant')),
  add constraint cancelled_by_someone check (cancelled_by is null or cancelled_at is not null);

------------------------------------------------------------------- the text of a contract

-- This moment, on the day of the app. In the demo the day is fixed, so a signature must not show the real day.
create function private.app_time() returns timestamptz
language sql stable security definer set search_path = '' as $$
  select (private.today() + (now() at time zone 'Africa/Dar_es_Salaam')::time) at time zone 'Africa/Dar_es_Salaam'
$$;

-- The 9 rules, in Swahili and in English. Only the Swahili text counts. The same as in PROJECT.md, and a test compares them.
-- A change here is only for new contracts: every contract keeps its own copy.
create function private.contract_rules(months integer) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_array(
    jsonb_build_array('Kodi hulipwa mapema, kwa miezi ' || months || ' kila mara.', 'Rent is paid in advance, ' || months || ' months each time.'),
    jsonb_build_array('Muda uliolipiwa unalindwa. Mwenye nyumba hawezi kumtoa mpangaji kabla muda huo haujaisha.', 'Paid time is protected. The owner cannot make the tenant leave before it ends.'),
    jsonb_build_array('Mpangaji anaweza kuondoka mapema. Kodi iliyolipwa hairudishwi.', 'The tenant can leave early. Paid rent is not refunded.'),
    jsonb_build_array('Muda uliolipiwa ukiisha bila malipo mapya, kodi inahesabiwa kuwa imechelewa kuanzia siku ya kwanza.', 'When the paid time ends without a new payment, rent is late from the first day.'),
    jsonb_build_array('Kodi ikichelewa, mwenye nyumba hawezi kumtaka mpangaji aondoke bila kumpa notisi ya maandishi ya siku 30.', 'If rent is late, the owner cannot ask the tenant to leave without 30 days'' written notice.'),
    jsonb_build_array('Mwenye nyumba hawezi kumfungia mpangaji nje wala kuondoa vitu vyake.', 'The owner cannot lock the tenant out or remove their things.'),
    jsonb_build_array('Mkataba ukiisha na mpangaji akiendelea kuishi hapo, masharti haya yanaendelea.', 'If the contract ends and the tenant still lives there, these rules continue.'),
    jsonb_build_array('Mabadiliko yoyote yanahitaji mkataba mpya uliosainiwa na pande zote mbili.', 'Any change needs a new contract, signed by both.'),
    jsonb_build_array('Hadi siku ya kuanza, kama hakuna kodi iliyolipwa, kila upande unaweza kufuta mkataba huu kwa kutoa sababu.', 'Until the start day, if no rent was paid, each side can cancel this contract by giving a reason.'))
$$;

-- Writes the contract from what the database knows. Nobody can send another text, name or price.
create function private.write_contract(tenancy uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.contracts (tenancy_id, version, created_at, terms)
  select t.id, t.contract_version, private.app_time(), jsonb_build_object('sample', true, 'home', t.home_name, 'unit', t.unit_name, 'area', p.area,
    'owner', o.name, 'tenant', r.name, 'start', t.start_on, 'end', t.end_on, 'monthly_rent', t.monthly_rent, 'months_per_payment', t.months_per_payment,
    'rules', private.contract_rules(t.months_per_payment))
  from public.tenancies t join public.units u on u.id = t.unit_id join public.properties p on p.id = u.property_id
  join public.profiles o on o.id = p.owner_id join public.profiles r on r.id = t.tenant_id where t.id = tenancy
$$;

------------------------------------------------------------------- rules that hold for everyone, the server too

create or replace function private.change_tenancy() returns trigger
language plpgsql set search_path = '' as $$
declare
  terms constant text[] := '{start_on,end_on,monthly_rent,months_per_payment,contract_version}';
  free constant text[] := '{moved_out_on,move_out_reason,still_living_on,cancelled_at,cancelled_by,signed_at}';
begin
  -- The second signature sets this once. The sample data signs also for people who already left.
  if new.signed_at is distinct from old.signed_at and (old.signed_at is not null or to_jsonb(new) - 'signed_at' is distinct from to_jsonb(old) - 'signed_at') then
    raise exception 'The day of signing is set once' using errcode = 'check_violation';
  elsif new.signed_at is distinct from old.signed_at then
    return new;
  end if;
  if old.moved_out_on is not null then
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
  if new.cancelled_at is null and new.moved_out_on is not null and old.signed_at is null then
    raise exception 'Not signed by both yet, so nobody can move out' using errcode = 'check_violation';
  end if;
  if new.cancelled_at is null and new.moved_out_on > private.today() or new.still_living_on > private.today() then
    raise exception 'The date cannot be in the future' using errcode = 'check_violation';
  end if;
  return new;
end $$;

-- A contract is never edited, signed or not. A change is a new version.
create or replace function private.change_contract() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  raise exception 'A contract is never changed. A change is a new version' using errcode = 'check_violation';
end $$;

-- Only the two sides of the newest version sign.
create or replace function private.sign_contract() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    raise exception 'A signature cannot be changed' using errcode = 'check_violation';
  end if;
  if not exists (select from public.contracts c join public.tenancies t on t.id = c.tenancy_id join public.units u on u.id = t.unit_id join public.properties p on p.id = u.property_id
    where c.id = new.contract_id and c.version = t.contract_version and t.cancelled_at is null and new.signer_id in (t.tenant_id, p.owner_id)) then
    raise exception 'Only the owner and the tenant sign, and only the newest contract' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create function private.both_signed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.tenancies t set signed_at = new.signed_at from public.contracts c
  where c.id = new.contract_id and t.id = c.tenancy_id and t.signed_at is null
    and (select count(*) from public.signatures s where s.contract_id = c.id) = 2;
  return null;
end $$;
create trigger both_signed after insert on public.signatures for each row execute function private.both_signed();

-- Waits for a cancel that is being saved at this moment, and the cancel waits for a payment that is being saved.
create or replace function private.check_not_cancelled() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  tenancy public.tenancies;
begin
  select * into tenancy from public.tenancies where id = new.tenancy_id for share;
  if tenancy.cancelled_at is not null then
    raise exception 'This move-in was cancelled' using errcode = 'insufficient_privilege';
  end if;
  -- The sample data and other work without a person can add old payments first.
  if tenancy.signed_at is null and auth.uid() is not null then
    raise exception 'Not signed by both yet, so nothing can be paid' using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;

create or replace function private.can_add_receipt(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.tenancies
    where id::text = split_part(path, '/', 1) and tenant_id = (select auth.uid()) and moved_out_on is null and signed_at is not null)
$$;

------------------------------------------------------------------- what is there already

update public.tenancies t set signed_at = signed.at from (
  select c.tenancy_id, max(s.signed_at) as at from public.contracts c join public.signatures s on s.contract_id = c.id group by c.tenancy_id having count(*) = 2) signed
where signed.tenancy_id = t.id;
-- Someone who was accepted before this, and has no contract yet, gets one to sign.
select private.write_contract(t.id) from public.tenancies t
where t.moved_out_on is null and not exists (select from public.contracts c where c.tenancy_id = t.id);

------------------------------------------------------------------- who can read and write

-- The owner reads every version. The tenant reads a version only after the owner signed it.
create function private.reads_contract(contract uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.contracts c join public.tenancies t on t.id = c.tenancy_id where c.id = contract and (
    private.owns_unit(t.unit_id)
    or t.tenant_id = (select auth.uid()) and exists (select from public.signatures s where s.contract_id = c.id and s.signer_id <> t.tenant_id)))
$$;
drop policy "Both sides read" on public.contracts;
drop policy "Both sides read" on public.signatures;
create policy "The owner, and the tenant after the owner signed" on public.contracts for select to authenticated using (private.reads_contract(id));
create policy "The owner, and the tenant after the owner signed" on public.signatures for select to authenticated using (private.reads_contract(contract_id));

-- Only the functions below write contracts and signatures.
drop policy "Owners prepare" on public.contracts;
drop policy "Owners change before signing" on public.contracts;
drop policy "Sign for yourself" on public.signatures;
revoke insert (tenancy_id, terms), update (terms) on public.contracts from authenticated;
revoke insert (contract_id, signer_id) on public.signatures from authenticated;
drop function private.is_party_to_contract(uuid, boolean);

------------------------------------------------------------------- sign, change, cancel

-- done, changed (there is a newer version), late (the start day has passed), cancelled or gone
create function public.sign_contract(p_contract uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  c public.contracts;
  t public.tenancies;
begin
  perform private.one_line();
  select * into c from public.contracts where id = p_contract and private.reads_contract(id);
  if c.id is null then return 'gone'; end if;
  select * into t from public.tenancies where id = c.tenancy_id for update;
  if t.cancelled_at is not null then return 'cancelled'; end if;
  if c.version <> t.contract_version then return 'changed'; end if;
  if exists (select from public.signatures where contract_id = c.id and signer_id = auth.uid()) then return 'done'; end if;
  if t.moved_out_on is not null then return 'gone'; end if;
  if t.start_on < private.today() then return 'late'; end if;
  insert into public.signatures (contract_id, signer_id, signed_at) values (c.id, auth.uid(), private.app_time());
  return 'done';
end $$;

-- p_contract is the version that the owner looked at, so two phones never make two new ones.
-- done, changed (another phone already made a newer one), signed (the tenant signed it), day, same (nothing is different), form, cancelled or gone
create function public.change_contract(p_contract uuid, p_start date, p_rent integer, p_months integer) returns text
language plpgsql security definer set search_path = '' as $$
declare
  c public.contracts;
  t public.tenancies;
begin
  perform private.one_line();
  select * into c from public.contracts where id = p_contract and private.owns_tenancy(tenancy_id);
  if c.id is null then return 'gone'; end if;
  select * into t from public.tenancies where id = c.tenancy_id for update;
  if t.cancelled_at is not null then return 'cancelled'; end if;
  if t.signed_at is not null then return 'signed'; end if;
  if t.moved_out_on is not null then return 'gone'; end if;
  if c.version <> t.contract_version then
    -- A second tap, or a first try whose answer got lost on the way.
    return case when t.contract_version = c.version + 1 and (t.start_on, t.monthly_rent, t.months_per_payment) = (p_start, p_rent, p_months) then 'done' else 'changed' end;
  end if;
  if p_start is null or p_rent is null or p_months is null or p_rent not between 1 and 1000000000 or p_months not in (3, 6, 12) then return 'form'; end if;
  if (t.start_on, t.monthly_rent, t.months_per_payment) = (p_start, p_rent, p_months) then return 'same'; end if;
  if p_start < private.first_day(t.unit_id) or p_start > private.today() + 365 then return 'day'; end if;
  update public.tenancies set start_on = p_start, end_on = (p_start + interval '1 year')::date - 1, monthly_rent = p_rent, months_per_payment = p_months,
    contract_version = contract_version + 1 where id = t.id;
  perform private.write_contract(t.id);
  return 'done';
end $$;

-- For both sides, always with a reason that the other side can read. Before both have signed: always. After that: until and on the start day,
-- when no payment is confirmed or waiting.
-- p_signed is what the page showed: signed by both or not. When someone signs at the same moment, nobody cancels a signed contract without knowing it.
-- done, already (the other side cancelled it), signed (it was signed a moment ago), waiting (a payment waits for an answer), paid, late, form or gone
create function public.cancel_tenancy(p_tenancy uuid, p_reason text, p_signed boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  t public.tenancies;
  me text;
begin
  perform private.one_line();
  select * into t from public.tenancies where id = p_tenancy and (tenant_id = auth.uid() or private.owns_unit(unit_id)) for update;
  if t.id is null then return 'gone'; end if;
  me := case when t.tenant_id = auth.uid() then 'tenant' else 'owner' end;
  if t.cancelled_at is not null then return case when t.cancelled_by is distinct from me then 'already' else 'done' end; end if;
  if t.moved_out_on is not null then return 'gone'; end if;
  if coalesce(length(btrim(p_reason)), 0) not between 1 and 500 then return 'form'; end if;
  if t.signed_at is not null and p_signed is not true then return 'signed'; end if;
  if exists (select from public.payments where tenancy_id = t.id and status = 'waiting') then return 'waiting'; end if;
  if exists (select from public.payments where tenancy_id = t.id and status = 'confirmed') then return 'paid'; end if;
  if t.signed_at is not null and t.start_on < private.today() then return 'late'; end if;
  update public.tenancies set cancelled_at = private.app_time(), cancelled_by = me, moved_out_on = start_on - 1, move_out_reason = btrim(p_reason) where id = t.id;
  if t.was_listed then
    update public.units set on_public_list = true where id = t.unit_id;
  end if;
  return 'done';
end $$;

-- Only for the app that was online before this. A later update removes it. It has no reason, so it stops when both have signed.
create or replace function public.cancel_move_in(p_tenancy uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  t public.tenancies;
begin
  perform private.one_line();
  select * into t from public.tenancies where id = p_tenancy and private.owns_unit(unit_id) for update;
  if t.id is null then return 'gone'; end if;
  if t.cancelled_at is not null then return 'done'; end if;
  if t.moved_out_on is not null or t.signed_at is not null or t.start_on < private.today() then return 'late'; end if;
  return public.cancel_tenancy(p_tenancy, 'The move-in was cancelled', false);
end $$;

------------------------------------------------------------------- accepting also makes the contract

create or replace function public.accept_application(p_application uuid, p_unit uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  a public.applications;
  room public.units;
  made uuid;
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
  values (room.id, a.applicant_id, a.move_in_on, (a.move_in_on + interval '1 year')::date - 1, a.monthly_rent, a.months_per_payment, a.id, room.on_public_list) returning id into made;
  perform private.write_contract(made);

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

-- Also who cancelled, and why, and the contract that belongs to it.
create or replace function public.my_applications() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'status', a.status, 'moveIn', a.move_in_on, 'people', a.people,
    'rent', a.monthly_rent, 'months', a.months_per_payment, 'home', private.home_facts(a.unit_id),
    'owner', o.name,
    -- Only true when someone else has it now, not when that move-in was cancelled.
    'someoneElse', a.closed is not distinct from 'taken' and not exists (select from private.empty_rooms(a.unit_id)),
    'otherHome', a.closed is not distinct from 'other home',
    'cancelled', t.cancelled_at is not null, 'cancelledBy', t.cancelled_by, 'tenancyId', t.id,
    'reason', case when t.cancelled_by is not null then t.move_out_reason end) order by a.created_at desc), '[]')
  from public.applications a join public.units u on u.id = a.unit_id join public.properties p on p.id = u.property_id
  join public.profiles o on o.id = p.owner_id left join public.tenancies t on t.application_id = a.id
  where a.applicant_id = (select auth.uid())
$$;

------------------------------------------------------------------- who can use these

revoke execute on function private.app_time(), private.contract_rules(integer), private.write_contract(uuid), private.both_signed(), private.reads_contract(uuid) from public, anon, authenticated;
grant execute on function private.app_time(), private.contract_rules(integer), private.write_contract(uuid), private.both_signed(), private.reads_contract(uuid) to service_role;
grant execute on function private.reads_contract(uuid) to authenticated;
revoke execute on function public.sign_contract(uuid), public.change_contract(uuid, date, integer, integer), public.cancel_tenancy(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.sign_contract(uuid), public.change_contract(uuid, date, integer, integer), public.cancel_tenancy(uuid, text, boolean) to authenticated;
