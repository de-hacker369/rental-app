-- PUT THE SAMPLE DATA BACK. Belmont runs this in Supabase's SQL Editor after a tester.
--
-- It starts again: the 7 sample homes of Amina and Joseph, their tenants, payments, contracts, visits and costs.
-- It also puts the day of the app back to 29 December 2026.
-- It removes: homes that testers added to Amina's or Joseph's account after the moment below.
-- It also removes accounts that were made by applying for a sample home, but only when nothing links them to another home.
-- It never touches: the 15 first accounts, every other log in, email and password, and every other home. It compares those before and after,
-- and if anything is different, it cancels everything. It does all of its work, or nothing.
-- The last numbers count what is on homes that are not sample homes. It only counts them.
--
-- The sample data is the same as in seed.sql, without the "Second Owner", who lives only on the practice copy. tests/put-back.sh checks that.

do $put_back$
declare
  testers_start constant timestamptz := '2026-12-30 22:00+00';
  sample constant uuid[] := array[
    'a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000004',
    'a0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000008'];
  first_day constant timestamptz := '2026-12-29 12:00+00';
  owner uuid;
  joseph uuid;
  homes uuid[];
  kept uuid[];
  first_people uuid[];
  leaving uuid[]; -- the accounts that go away
  before text;
  after text;
  look constant text := $look$
    select md5(concat_ws('/',
      (select string_agg(concat_ws(' ', x.id, x.email, x.encrypted_password, x.email_confirmed_at, x.banned_until, x.deleted_at), ',' order by x.id) from auth.users x where x.id <> all($2)),
      (select string_agg(x::text, ',' order by x.id) from auth.identities x where x.user_id <> all($2)),
      (select string_agg(x::text, ',' order by x.id) from public.properties x where x.id = any($1)),
      (select string_agg(x::text, ',' order by x.property_id) from public.property_locations x where x.property_id = any($1)),
      (select string_agg(x::text, ',' order by x.id) from public.units x where x.property_id = any($1)),
      (select string_agg(x::text, ',' order by x::text) from public.photos x where x.property_id = any($1)),
      (select string_agg(x::text, ',' order by x.id) from public.costs x where x.property_id = any($1)),
      (select string_agg(x::text, ',' order by x.id) from public.viewings x join public.units u on u.id = x.unit_id where u.property_id = any($1)),
      (select string_agg(x::text, ',' order by x.id) from public.applications x join public.units u on u.id = x.unit_id where u.property_id = any($1)),
      (select string_agg(x::text, ',' order by x.id) from public.invites x join public.units u on u.id = x.unit_id where u.property_id = any($1)),
      (select string_agg(x::text, ',' order by x.id) from public.tenancies x join public.units u on u.id = x.unit_id where u.property_id = any($1)),
      (select string_agg(x::text, ',' order by x.id) from public.move_outs x join public.tenancies t on t.id = x.tenancy_id join public.units u on u.id = t.unit_id where u.property_id = any($1)),
      (select string_agg(x::text, ',' order by x.id) from public.stay_answers x join public.tenancies t on t.id = x.tenancy_id join public.units u on u.id = t.unit_id where u.property_id = any($1)),
      (select string_agg(x::text, ',' order by x.id) from public.payments x join public.tenancies t on t.id = x.tenancy_id join public.units u on u.id = t.unit_id where u.property_id = any($1)),
      (select string_agg(x::text, ',' order by x.id) from public.contracts x join public.tenancies t on t.id = x.tenancy_id join public.units u on u.id = t.unit_id where u.property_id = any($1)),
      (select string_agg(x::text, ',' order by x::text) from public.signatures x join public.contracts c on c.id = x.contract_id join public.tenancies t on t.id = c.tenancy_id join public.units u on u.id = t.unit_id where u.property_id = any($1)),
      (select count(*)::text from public.properties x where x.id = any($1))))
  $look$;
begin
  -- Testers wait a moment, so nobody can save something in the middle.
  set local lock_timeout = '10s';
  perform private.one_line();
  lock table public.properties, public.units, public.photos, public.property_locations, public.tenancies, public.move_outs, public.stay_answers, public.payments, public.contracts,
    public.signatures, public.costs, public.viewings, public.applications, public.invites, private.account_places in access exclusive mode;

  -- A home with tenants cannot be deleted in the app, so the first sample home always shows who the owner is.
  select p.owner_id into owner from public.properties p join public.profiles o on o.id = p.owner_id and o.role = 'owner' where p.id = sample[1];
  if owner is null then
    raise exception 'The sample owner was not found, so nothing was changed';
  end if;
  select o.id into joseph from public.profiles o join auth.users a using (id) where a.email = 'joseph@example.com' and o.role = 'owner';
  if joseph is null then
    raise exception 'Joseph was not found, so nothing was changed';
  end if;
  select array_agg(id) || owner || joseph into first_people from auth.users where email in ('rehema@example.com', 'asha@example.com', 'daudi@example.com', 'juma@example.com',
    'neema@example.com', 'baraka@example.com', 'halima@example.com', 'salim@example.com', 'pendo@example.com', 'zawadi@example.com',
    'musa@example.com', 'joyce@example.com', 'salma@example.com');
  if coalesce(cardinality(first_people), 0) <> 15 then
    raise exception 'A sample person is missing, so nothing was changed';
  end if;

  select sample || coalesce(array_agg(id), '{}') into homes from public.properties
  where owner_id in (owner, joseph) and id::text not like 'a0000000-0000-4000-8000-%' and created_at >= testers_start;
  select coalesce(array_agg(id), '{}') into kept from public.properties where id <> all(homes);

  -- Made by applying for a sample home, after the 15 first accounts, and with nothing that links the person to a home that stays.
  select coalesce(array_agg(a.id), '{}') into leaving
  from auth.users a join private.account_places made on made.account_id = a.id join public.profiles p on p.id = a.id
  where made.property_id = any(sample) and a.id <> all(first_people) and a.created_at >= timestamptz '2026-12-31 00:00+00' and p.role = 'tenant'
    and not exists (select from public.properties h where h.owner_id = a.id)
    and not exists (select from public.applications x join public.units u on u.id = x.unit_id where x.applicant_id = a.id and u.property_id = any(kept))
    and not exists (select from public.tenancies x join public.units u on u.id = x.unit_id where x.tenant_id = a.id and u.property_id = any(kept))
    and not exists (select from public.payments x join public.tenancies t on t.id = x.tenancy_id join public.units u on u.id = t.unit_id where x.recorded_by = a.id and u.property_id = any(kept));
  if leaving && first_people then
    raise exception 'One of the first accounts would go away, so nothing was changed';
  end if;
  execute look into before using kept, leaving;

  -- The day of the demo, also after someone tried a later one. Real days stay real days.
  update private.settings set app_day = '2026-12-29' where app_day is not null;

  ---------------------------------------------------------------- take the old sample data away
  -- The app may never delete these, so the rule is off only inside this command.
  alter table public.stay_answers disable trigger never_delete;
  alter table public.move_outs disable trigger never_delete;
  alter table public.signatures disable trigger never_delete;
  alter table public.contracts disable trigger never_delete;
  alter table public.payments disable trigger never_delete;
  alter table public.tenancies disable trigger never_delete;

  delete from public.signatures where contract_id in (select c.id from public.contracts c join public.tenancies t on t.id = c.tenancy_id join public.units u on u.id = t.unit_id where u.property_id = any(homes));
  delete from public.contracts where tenancy_id in (select t.id from public.tenancies t join public.units u on u.id = t.unit_id where u.property_id = any(homes));
  delete from public.payments where tenancy_id in (select t.id from public.tenancies t join public.units u on u.id = t.unit_id where u.property_id = any(homes));
  delete from public.stay_answers where tenancy_id in (select t.id from public.tenancies t join public.units u on u.id = t.unit_id where u.property_id = any(homes));
  delete from public.move_outs where tenancy_id in (select t.id from public.tenancies t join public.units u on u.id = t.unit_id where u.property_id = any(homes));
  delete from public.tenancies where unit_id in (select id from public.units where property_id = any(homes));
  delete from public.costs where property_id = any(homes);
  delete from public.applications where unit_id in (select id from public.units where property_id = any(homes));
  delete from public.viewings where unit_id in (select id from public.units where property_id = any(homes));
  delete from public.invites where unit_id in (select id from public.units where property_id = any(homes));
  delete from public.properties where id = any(homes);
  delete from auth.users where id = any(leaving);
  delete from private.account_places made where property_id = any(homes) and not exists (select from auth.users a where a.id = made.account_id);

  alter table public.stay_answers enable trigger never_delete;
  alter table public.move_outs enable trigger never_delete;
  alter table public.signatures enable trigger never_delete;
  alter table public.contracts enable trigger never_delete;
  alter table public.payments enable trigger never_delete;
  alter table public.tenancies enable trigger never_delete;

  ---------------------------------------------------------------- names and phone numbers
  update public.profiles p set name = v.name from (values
    ('rehema', 'Rehema (sample)'), ('asha', 'Asha (sample)'), ('daudi', 'Daudi (sample)'), ('juma', 'Juma (sample)'),
    ('neema', 'Neema (sample)'), ('baraka', 'Baraka (sample)'), ('halima', 'Halima (sample)'), ('salim', 'Salim (sample)'),
    ('pendo', 'Pendo (sample)'), ('zawadi', 'Zawadi (sample)'), ('musa', 'Musa (sample)'), ('joyce', 'Joyce (sample)'),
    ('joseph', 'Joseph (sample)'), ('salma', 'Salma (sample)')
  ) as v (key, name) join auth.users a on a.email = v.key || '@example.com' where p.id = a.id;
  update public.profiles set name = 'Amina (sample)' where id = owner;
  insert into public.phone_numbers select a.id, v.phone from (values
    ('rehema', '0700 000 003'), ('asha', '0700 000 004'), ('daudi', '0700 000 005'), ('juma', '0700 000 007'),
    ('neema', '0700 000 008'), ('baraka', '0700 000 009'), ('halima', '0700 000 010'), ('salim', '0700 000 011'),
    ('pendo', '0700 000 012'), ('zawadi', '0700 000 013'), ('musa', '0700 000 014'), ('joyce', '0700 000 015'),
    ('joseph', '0700 000 016'), ('salma', '0700 000 017')
  ) as v (key, phone) join auth.users a on a.email = v.key || '@example.com'
  union all select owner, '0700 000 001'
  on conflict (person_id) do update set phone = excluded.phone;

  ---------------------------------------------------------------- homes
  insert into public.properties (id, owner_id, name, type, area, water, electricity_meter, security, near, created_at) values
    (sample[1], owner, 'Mbezi House', 'house', 'Mbezi, Dar es Salaam', 'DAWASA', 'own', 'Wall and gate', '{shops,school,tarmac road}', first_day),
    (sample[2], owner, 'Kigamboni House', 'house', 'Kigamboni, Dar es Salaam', 'DAWASA and a tank', 'own', 'Wall and gate', '{shops,tarmac road}', first_day),
    (sample[3], owner, 'Sinza Rooms', 'rooms', 'Sinza, Dar es Salaam', 'DAWASA and a tank', 'shared', 'Wall, gate and guard', '{bus stop,shops,school,hospital}', first_day),
    (sample[4], owner, 'Tegeta House', 'house', 'Tegeta, Dar es Salaam', 'DAWASA and a tank', 'own', 'Wall, gate and guard', '{bus stop,shops,school,hospital,tarmac road}', first_day),
    (sample[5], owner, 'Goba House', 'house', 'Goba, Dar es Salaam', 'DAWASA and a tank', 'own', 'Wall and gate', '{shops,school}', first_day),
    (sample[6], owner, 'Kijitonyama Apartment', 'apartment', 'Kijitonyama, Dar es Salaam', 'DAWASA and a tank', 'own', 'Wall, gate and guard', '{bus stop,shops,hospital,tarmac road}', first_day),
    (sample[7], joseph, 'Temeke Rooms', 'rooms', 'Temeke, Dar es Salaam', 'DAWASA and a tank', 'shared', 'Wall and gate', '{bus stop,shops,school}', first_day);
  insert into public.property_locations values
    (sample[1], 'https://www.google.com/maps?q=-6.72,39.21'), (sample[2], 'https://www.google.com/maps?q=-6.86,39.32'),
    (sample[3], 'https://www.google.com/maps?q=-6.78,39.23'), (sample[4], 'https://www.google.com/maps?q=-6.66,39.17'),
    (sample[5], 'https://www.google.com/maps?q=-6.73,39.15'), (sample[6], 'https://www.google.com/maps?q=-6.77,39.24'),
    (sample[7], 'https://www.google.com/maps?q=-6.86,39.26');
  insert into public.units (id, property_id, name, bedrooms, bathrooms, parking, monthly_rent, months_per_payment, free_from, on_public_list, created_at) values
    ('b0000000-0000-4000-8000-000000000010', sample[1], 'Whole house', 3, 2, true, 600000, 6, null, false, first_day),
    ('b0000000-0000-4000-8000-000000000020', sample[2], 'Whole house', 2, 1, true, 350000, 3, null, false, first_day),
    ('b0000000-0000-4000-8000-000000000031', sample[3], 'Room 1', 1, 1, false, 150000, 3, null, false, first_day),
    ('b0000000-0000-4000-8000-000000000032', sample[3], 'Room 2', 1, 1, false, 150000, 3, null, false, first_day),
    ('b0000000-0000-4000-8000-000000000033', sample[3], 'Room 3', 1, 1, false, 150000, 3, null, false, first_day),
    ('b0000000-0000-4000-8000-000000000040', sample[4], 'Whole house', 3, 2, true, 500000, 3, '2027-01-01', true, first_day),
    ('b0000000-0000-4000-8000-000000000060', sample[5], 'Whole house', 3, 2, true, 450000, 6, null, true, first_day),
    ('b0000000-0000-4000-8000-000000000070', sample[6], 'Whole apartment', 2, 1, false, 650000, 3, null, true, first_day),
    ('b0000000-0000-4000-8000-000000000081', sample[7], 'Room 1', 1, 1, false, 100000, 3, null, false, first_day),
    ('b0000000-0000-4000-8000-000000000082', sample[7], 'Room 2', 1, 1, false, 100000, 3, null, true, first_day),
    ('b0000000-0000-4000-8000-000000000083', sample[7], 'Room 3', 1, 1, false, 100000, 3, null, true, first_day),
    ('b0000000-0000-4000-8000-000000000084', sample[7], 'Room 4', 1, 1, false, 100000, 3, null, true, first_day);
  insert into public.photos (property_id, path, caption, position) values
    (sample[1], '/photos/mbezi-house.jpg', 'Outside', 1), (sample[2], '/photos/kigamboni-house.jpg', 'Outside', 1),
    (sample[3], '/photos/sinza-rooms.jpg', 'Outside', 1), (sample[4], '/photos/tegeta-house.jpg', 'Outside', 1),
    (sample[4], '/photos/living-room.jpg', 'Living room', 2), (sample[4], '/photos/bedroom.jpg', 'Bedroom', 3),
    (sample[4], '/photos/kitchen.jpg', 'Kitchen', 4),
    (sample[5], '/photos/goba-house.jpg', 'Outside', 1), (sample[5], '/photos/goba-living-room.jpg', 'Living room', 2),
    (sample[5], '/photos/goba-bedroom.jpg', 'Bedroom', 3), (sample[6], '/photos/kijitonyama-apartment.jpg', 'Outside', 1),
    (sample[6], '/photos/kijitonyama-living-room.jpg', 'Living room', 2), (sample[7], '/photos/temeke-rooms.jpg', 'Outside', 1),
    (sample[7], '/photos/temeke-room.jpg', 'Inside a room', 2);

  ---------------------------------------------------------------- tenants and what they paid
  insert into public.tenancies (id, unit_id, tenant_id, start_on, end_on, monthly_rent, months_per_payment, moved_out_on, move_out_reason)
  select ('c0000000-0000-4000-8000-0000000000' || v.n)::uuid, ('b0000000-0000-4000-8000-0000000000' || v.unit)::uuid, a.id,
    v.start_on::date, v.end_on::date, v.rent, v.months, v.moved_out_on::date, v.reason
  from (values
    ('01', 'asha', '10', '2026-12-01', '2027-11-30', 600000, 6, null, null),
    ('02', 'juma', '20', '2026-02-01', '2027-01-31', 350000, 3, null, null),
    ('03', 'neema', '31', '2026-11-01', '2027-10-31', 150000, 3, null, null),
    ('04', 'baraka', '32', '2026-09-01', '2027-08-31', 150000, 3, null, null),
    ('05', 'rehema', '33', '2026-10-01', '2027-09-30', 150000, 3, null, null),
    ('06', 'halima', '10', '2025-04-01', '2026-09-30', 600000, 6, '2026-09-30', 'Moved to another city'),
    ('07', 'salim', '20', '2025-02-01', '2026-01-31', 350000, 3, '2026-01-31', 'Contract ended'),
    ('08', 'pendo', '31', '2025-01-01', '2026-06-30', 150000, 3, '2026-06-30', 'Contract ended'),
    ('09', 'zawadi', '32', '2025-02-01', '2026-07-31', 150000, 3, '2026-07-31', 'Moved closer to work'),
    ('10', 'musa', '33', '2025-01-01', '2026-09-30', 150000, 3, '2026-09-30', 'Contract ended'),
    ('11', 'joyce', '40', '2025-01-01', '2026-09-30', 500000, 3, '2026-09-30', 'Bought a house'),
    ('12', 'salma', '81', '2025-12-29', '2026-12-28', 100000, 3, null, null)
  ) as v (n, tenant, unit, start_on, end_on, rent, months, moved_out_on, reason)
  join auth.users a on a.email = v.tenant || '@example.com';

  -- One confirmed payment on the first day of each paid period.
  insert into public.payments (tenancy_id, amount, method, reference, paid_on, status, recorded_by, created_at, answered_at)
  select t.id, t.monthly_rent * t.months_per_payment, 'M-Pesa',
    'SAMPLE-' || lpad((row_number() over (order by t.start_on, t.id, month))::text, 4, '0'),
    (t.start_on + make_interval(months => month))::date, 'confirmed', t.tenant_id,
    t.start_on + make_interval(months => month), t.start_on + make_interval(months => month)
  from (values ('01', 6), ('02', 12), ('03', 3), ('04', 3), ('05', 3), ('06', 18), ('07', 12), ('08', 18), ('09', 18), ('10', 21), ('11', 21)) as s (n, paid_months)
  join public.tenancies t on t.id = ('c0000000-0000-4000-8000-0000000000' || s.n)::uuid
  cross join lateral generate_series(0, s.paid_months - 1, t.months_per_payment) as month;

  -- Salma paid four times, so the contract and the paid time both ended yesterday.
  insert into public.payments (tenancy_id, amount, method, reference, paid_on, status, recorded_by, created_at, answered_at)
  select t.id, 300000, 'M-Pesa', v.reference, v.day::date, 'confirmed', t.tenant_id, v.day::date, v.day::date
  from (values ('SAMPLE-1201', '2025-12-29'), ('SAMPLE-1202', '2026-03-29'), ('SAMPLE-1203', '2026-06-29'), ('SAMPLE-1204', '2026-09-29')) as v (reference, day), public.tenancies t where t.id = 'c0000000-0000-4000-8000-000000000012';

  -- Rehema's payment that is waiting for the owner.
  insert into public.payments (id, tenancy_id, amount, method, reference, paid_on, receipt_path, recorded_by)
  select 'd0000000-0000-4000-8000-000000000001', id, 450000, 'M-Pesa', 'SAMPLE-1107', '2026-12-29', id || '/sample-receipt.jpg', tenant_id
  from public.tenancies where id = 'c0000000-0000-4000-8000-000000000005';

  -- The names and the whole text are saved with each contract, so a later change of our wording never changes a signed one.
  insert into public.contracts (tenancy_id, terms)
  select t.id, jsonb_build_object('sample', true, 'home', t.home_name, 'unit', t.unit_name, 'area', p.area, 'owner', o.name, 'tenant', r.name,
    'start', t.start_on, 'end', t.end_on, 'monthly_rent', t.monthly_rent, 'months_per_payment', t.months_per_payment, 'rules', jsonb_build_array(
      jsonb_build_array('Kodi hulipwa mapema, kwa miezi ' || t.months_per_payment || ' kila mara.', 'Rent is paid in advance, ' || t.months_per_payment || ' months each time.'),
      jsonb_build_array('Muda uliolipiwa unalindwa. Mwenye nyumba hawezi kumtoa mpangaji kabla muda huo haujaisha.', 'Paid time is protected. The owner cannot make the tenant leave before it ends.'),
      jsonb_build_array('Mpangaji anaweza kuondoka mapema. Kodi iliyolipwa hairudishwi.', 'The tenant can leave early. Paid rent is not refunded.'),
      jsonb_build_array('Muda uliolipiwa ukiisha, mpangaji ana siku 3 za kulipa. Kuanzia siku ya nne kodi inahesabiwa kuwa imechelewa, na siku za kuchelewa zinahesabiwa kuanzia siku ya kwanza.', 'When the paid time ends, the tenant has 3 days to pay. From the fourth day the rent is late, and the days late are counted from the first day.'),
      jsonb_build_array('Kodi ikichelewa, mwenye nyumba hawezi kumtaka mpangaji aondoke bila kumpa notisi ya maandishi ya siku 30.', 'If rent is late, the owner cannot ask the tenant to leave without 30 days'' written notice.'),
      jsonb_build_array('Mwenye nyumba hawezi kumfungia mpangaji nje wala kuondoa vitu vyake.', 'The owner cannot lock the tenant out or remove their things.'),
      jsonb_build_array('Mkataba ukiisha na mpangaji akiendelea kuishi hapo, masharti haya yanaendelea.', 'If the contract ends and the tenant still lives there, these rules continue.'),
      jsonb_build_array('Mabadiliko yoyote yanahitaji mkataba mpya uliosainiwa na pande zote mbili.', 'Any change needs a new contract, signed by both.'),
      jsonb_build_array('Hadi siku ya kuanza, kama hakuna kodi iliyolipwa, kila upande unaweza kufuta mkataba huu kwa kutoa sababu.', 'Until the start day, if no rent was paid, each side can cancel this contract by giving a reason.')))
  from public.tenancies t join public.units u on u.id = t.unit_id join public.properties p on p.id = u.property_id
  join public.profiles o on o.id = p.owner_id join public.profiles r on r.id = t.tenant_id where u.property_id = any(sample);
  insert into public.signatures (contract_id, signer_id, signed_at)
  select c.id, s.signer, t.start_on - interval '3 days'
  from public.contracts c join public.tenancies t on t.id = c.tenancy_id join public.units u on u.id = t.unit_id join public.properties p on p.id = u.property_id
  cross join lateral (values (t.tenant_id), (p.owner_id)) as s (signer) where u.property_id = any(sample);

  ---------------------------------------------------------------- visits, an application and costs
  insert into public.viewings (id, unit_id, visitor_name, visitor_phone, visit_on, visit_at, status, link_hash) values
    ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000040', 'Daudi (sample)', '0700 000 005', '2026-12-27', '10:00', 'accepted', encode(extensions.gen_random_bytes(32), 'hex')),
    ('e0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000040', 'Grace (sample)', '0700 000 006', '2027-01-09', '10:00', 'waiting', encode(extensions.gen_random_bytes(32), 'hex'));
  insert into public.applications (unit_id, applicant_id, viewing_id, move_in_on, people)
  select 'b0000000-0000-4000-8000-000000000040', id, 'e0000000-0000-4000-8000-000000000001', '2027-01-15', 3 from auth.users where email = 'daudi@example.com';

  insert into public.costs (property_id, unit_id, type, amount, spent_on, note) values
    (sample[3], null, 'repairs', 200000, '2025-09-17', 'Water pipes'),
    (sample[3], 'b0000000-0000-4000-8000-000000000031', 'repairs', 180000, '2026-07-08', 'New door and lock'),
    (sample[3], null, 'repairs', 350000, '2026-11-18', 'Electric wiring'),
    (sample[1], null, 'repairs', 900000, '2025-08-12', 'Roof'),
    (sample[1], null, 'repairs', 250000, '2026-10-14', 'Paint before the new tenant'),
    (sample[2], null, 'water', 400000, '2025-06-09', 'Water tank'),
    (sample[2], null, 'water', 300000, '2026-05-20', 'Water pump'),
    (sample[2], null, 'repairs', 150000, '2026-11-05', 'Gate'),
    (sample[4], null, 'repairs', 600000, '2025-05-06', 'Kitchen'),
    (sample[4], null, 'repairs', 750000, '2026-11-10', 'Paint and floors before the next tenant');
  insert into public.costs (property_id, type, amount, spent_on, note)
  select sample[3], 'security', 30000, day::date, 'Night guard'
  from generate_series(timestamp '2025-01-28', timestamp '2026-12-28', interval '1 month') as day;

  ---------------------------------------------------------------- the check
  execute look into after using kept, leaving;
  if before is distinct from after then
    raise exception 'Something that is not sample data would change, so nothing was changed';
  end if;
  perform set_config('put_back.accounts', cardinality(leaving)::text, false);
end $put_back$;

select 'Done. The sample data is back.' as result,
  (select count(*) from public.properties where id::text like 'a0000000-0000-4000-8000-00000000000_') as sample_homes,
  (select count(*) from public.payments where status = 'waiting') as payments_to_confirm,
  (select count(*) from public.properties where id::text not like 'a0000000-0000-4000-8000-%') as your_own_homes_not_touched,
  (select count(*) from auth.users where coalesce(encrypted_password, '') <> '') as log_ins_not_touched,
  current_setting('put_back.accounts') as test_accounts_removed,
  -- Only counted, never changed: what is on homes that are not sample homes.
  (select count(*) from public.viewings v join public.units u on u.id = v.unit_id where u.property_id::text not like 'a0000000-0000-4000-8000-%') as visits_asked_on_other_homes,
  (select count(*) from public.applications a join public.units u on u.id = a.unit_id where u.property_id::text not like 'a0000000-0000-4000-8000-%') as applications_on_other_homes,
  (select count(*) from public.tenancies t join public.units u on u.id = t.unit_id where t.moved_out_on is null and u.property_id::text not like 'a0000000-0000-4000-8000-%') as tenants_on_other_homes,
  (select count(*) from public.contracts c join public.tenancies t on t.id = c.tenancy_id join public.units u on u.id = t.unit_id where u.property_id::text not like 'a0000000-0000-4000-8000-%') as contracts_on_other_homes,
  (select app_day from private.settings) as day_of_the_app;
