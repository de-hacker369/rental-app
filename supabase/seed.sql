-- Fake data only, as listed in PROJECT.md. Running it again starts the data afresh and keeps the logins.
-- No passwords here: people made by this file cannot log in until someone sets one.

do $$
begin
  if exists (select from auth.users where email not like '%@example.com') then
    raise exception 'There are real people in this database, so the fake data was not loaded';
  end if;
  -- This file empties every table, so it must never run where someone keeps a property of their own.
  if exists (select from public.properties where id::text not like 'a0000000-0000-4000-8000-%') then
    raise exception 'There is a property here that is not sample data, so nothing was changed';
  end if;
end $$;

update private.settings set app_day = '2026-12-29';
truncate public.stay_answers, public.move_outs, public.costs, public.signatures, public.contracts, public.payments, public.tenancies, public.applications,
  public.viewings, public.invites, public.photos, public.units, public.property_locations, public.properties,
  public.phone_numbers, public.photo_folders, public.profiles;

create temporary table people (key text primary key, name text, phone text, role text);
insert into people values
  ('owner', 'Amina (sample)', '0700 000 001', 'owner'),
  ('owner2', 'Second Owner', '0700 000 002', 'owner'),
  ('rehema', 'Rehema (sample)', '0700 000 003', 'tenant'),
  ('asha', 'Asha (sample)', '0700 000 004', 'tenant'),
  ('daudi', 'Daudi (sample)', '0700 000 005', 'tenant'),
  ('juma', 'Juma (sample)', '0700 000 007', 'tenant'),
  ('neema', 'Neema (sample)', '0700 000 008', 'tenant'),
  ('baraka', 'Baraka (sample)', '0700 000 009', 'tenant'),
  ('halima', 'Halima (sample)', '0700 000 010', 'tenant'),
  ('salim', 'Salim (sample)', '0700 000 011', 'tenant'),
  ('pendo', 'Pendo (sample)', '0700 000 012', 'tenant'),
  ('zawadi', 'Zawadi (sample)', '0700 000 013', 'tenant'),
  ('musa', 'Musa (sample)', '0700 000 014', 'tenant'),
  ('joyce', 'Joyce (sample)', '0700 000 015', 'tenant'),
  ('joseph', 'Joseph (sample)', '0700 000 016', 'owner'),
  ('salma', 'Salma (sample)', '0700 000 017', 'tenant');

insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token, email_change_token_new, email_change)
select gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  key || '@example.com', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}', '', '', '', ''
from people where not exists (select from auth.users where email = key || '@example.com');

insert into auth.identities (id, provider_id, user_id, provider, identity_data, created_at, updated_at)
select gen_random_uuid(), u.id::text, u.id, 'email', jsonb_build_object('sub', u.id, 'email', u.email, 'email_verified', true), now(), now()
from auth.users u join people p on u.email = p.key || '@example.com'
where not exists (select from auth.identities i where i.user_id = u.id);

create temporary view person as
select p.key, u.id from people p join auth.users u on u.email = p.key || '@example.com';

insert into public.profiles (id, name, role)
select id, name, role from people join person using (key)
on conflict (id) do update set name = excluded.name, role = excluded.role;
insert into public.phone_numbers select id, phone from people join person using (key);

insert into public.properties (id, owner_id, name, type, area, water, electricity_meter, security, near)
select v.id::uuid, person.id, v.name, v.type, v.area, v.water, v.meter, v.security, v.near::text[]
from (values
  ('a0000000-0000-4000-8000-000000000001', 'owner', 'Mbezi House', 'house', 'Mbezi, Dar es Salaam', 'DAWASA', 'own', 'Wall and gate', '{shops,school,tarmac road}'),
  ('a0000000-0000-4000-8000-000000000002', 'owner', 'Kigamboni House', 'house', 'Kigamboni, Dar es Salaam', 'DAWASA and a tank', 'own', 'Wall and gate', '{shops,tarmac road}'),
  ('a0000000-0000-4000-8000-000000000003', 'owner', 'Sinza Rooms', 'rooms', 'Sinza, Dar es Salaam', 'DAWASA and a tank', 'shared', 'Wall, gate and guard', '{bus stop,shops,school,hospital}'),
  ('a0000000-0000-4000-8000-000000000004', 'owner', 'Tegeta House', 'house', 'Tegeta, Dar es Salaam', 'DAWASA and a tank', 'own', 'Wall, gate and guard', '{bus stop,shops,school,hospital,tarmac road}'),
  ('a0000000-0000-4000-8000-000000000005', 'owner2', 'Mikocheni Apartment', 'apartment', 'Mikocheni, Dar es Salaam', 'DAWASA', 'own', 'Gate and guard', '{}'),
  ('a0000000-0000-4000-8000-000000000006', 'owner', 'Goba House', 'house', 'Goba, Dar es Salaam', 'DAWASA and a tank', 'own', 'Wall and gate', '{shops,school}'),
  ('a0000000-0000-4000-8000-000000000007', 'owner', 'Kijitonyama Apartment', 'apartment', 'Kijitonyama, Dar es Salaam', 'DAWASA and a tank', 'own', 'Wall, gate and guard', '{bus stop,shops,hospital,tarmac road}'),
  ('a0000000-0000-4000-8000-000000000008', 'joseph', 'Temeke Rooms', 'rooms', 'Temeke, Dar es Salaam', 'DAWASA and a tank', 'shared', 'Wall and gate', '{bus stop,shops,school}')
) as v (id, owner, name, type, area, water, meter, security, near) join person on person.key = v.owner;

insert into public.property_locations
select id, 'https://www.google.com/maps?q=' || case name
  when 'Mbezi House' then '-6.72,39.21' when 'Kigamboni House' then '-6.86,39.32' when 'Sinza Rooms' then '-6.78,39.23'
  when 'Tegeta House' then '-6.66,39.17' when 'Goba House' then '-6.73,39.15' when 'Kijitonyama Apartment' then '-6.77,39.24'
  when 'Temeke Rooms' then '-6.86,39.26' else '-6.76,39.25' end
from public.properties;

insert into public.units (id, property_id, name, bedrooms, bathrooms, parking, monthly_rent, months_per_payment, free_from, on_public_list)
select ('b0000000-0000-4000-8000-0000000000' || v.n)::uuid, p.id, v.unit, v.bedrooms, v.bathrooms, v.parking, v.rent, v.months, v.free_from::date, v.listed
from (values
  ('10', 'Mbezi House', 'Whole house', 3, 2, true, 600000, 6, null, false),
  ('20', 'Kigamboni House', 'Whole house', 2, 1, true, 350000, 3, null, false),
  ('31', 'Sinza Rooms', 'Room 1', 1, 1, false, 150000, 3, null, false),
  ('32', 'Sinza Rooms', 'Room 2', 1, 1, false, 150000, 3, null, false),
  ('33', 'Sinza Rooms', 'Room 3', 1, 1, false, 150000, 3, null, false),
  ('40', 'Tegeta House', 'Whole house', 3, 2, true, 500000, 3, '2027-01-01', true),
  ('50', 'Mikocheni Apartment', 'Whole apartment', 2, 1, false, 700000, 6, null, true),
  ('60', 'Goba House', 'Whole house', 3, 2, true, 450000, 6, null, true),
  ('70', 'Kijitonyama Apartment', 'Whole apartment', 2, 1, false, 650000, 3, null, true),
  ('81', 'Temeke Rooms', 'Room 1', 1, 1, false, 100000, 3, null, false),
  ('82', 'Temeke Rooms', 'Room 2', 1, 1, false, 100000, 3, null, true),
  ('83', 'Temeke Rooms', 'Room 3', 1, 1, false, 100000, 3, null, true),
  ('84', 'Temeke Rooms', 'Room 4', 1, 1, false, 100000, 3, null, true)
) as v (n, property, unit, bedrooms, bathrooms, parking, rent, months, free_from, listed)
join public.properties p on p.name = v.property;

insert into public.photos (property_id, path, caption, position)
select p.id, '/photos/' || v.file || '.jpg', v.caption, v.position
from (values
  ('Mbezi House', 'mbezi-house', 'Outside', 1),
  ('Tegeta House', 'tegeta-house', 'Outside', 1), ('Tegeta House', 'living-room', 'Living room', 2),
  ('Tegeta House', 'bedroom', 'Bedroom', 3), ('Tegeta House', 'kitchen', 'Kitchen', 4),
  ('Kigamboni House', 'kigamboni-house', 'Outside', 1), ('Sinza Rooms', 'sinza-rooms', 'Outside', 1),
  ('Mikocheni Apartment', 'mikocheni-apartment', 'Outside', 1),
  ('Goba House', 'goba-house', 'Outside', 1), ('Goba House', 'goba-living-room', 'Living room', 2), ('Goba House', 'goba-bedroom', 'Bedroom', 3),
  ('Kijitonyama Apartment', 'kijitonyama-apartment', 'Outside', 1), ('Kijitonyama Apartment', 'kijitonyama-living-room', 'Living room', 2),
  ('Temeke Rooms', 'temeke-rooms', 'Outside', 1), ('Temeke Rooms', 'temeke-room', 'Inside a room', 2)
) as v (property, file, caption, position) join public.properties p on p.name = v.property;

create temporary table stays (n text, tenant text, unit text, start_on date, end_on date, rent int, months int, paid_months int, moved_out_on date, reason text);
insert into stays values
  ('01', 'asha', '10', '2026-12-01', '2027-11-30', 600000, 6, 6, null, null),
  ('02', 'juma', '20', '2026-02-01', '2027-01-31', 350000, 3, 12, null, null),
  ('03', 'neema', '31', '2026-11-01', '2027-10-31', 150000, 3, 3, null, null),
  ('04', 'baraka', '32', '2026-09-01', '2027-08-31', 150000, 3, 3, null, null),
  ('05', 'rehema', '33', '2026-10-01', '2027-09-30', 150000, 3, 3, null, null),
  ('06', 'halima', '10', '2025-04-01', '2026-09-30', 600000, 6, 18, '2026-09-30', 'Moved to another city'),
  ('07', 'salim', '20', '2025-02-01', '2026-01-31', 350000, 3, 12, '2026-01-31', 'Contract ended'),
  ('08', 'pendo', '31', '2025-01-01', '2026-06-30', 150000, 3, 18, '2026-06-30', 'Contract ended'),
  ('09', 'zawadi', '32', '2025-02-01', '2026-07-31', 150000, 3, 18, '2026-07-31', 'Moved closer to work'),
  ('10', 'musa', '33', '2025-01-01', '2026-09-30', 150000, 3, 21, '2026-09-30', 'Contract ended'),
  ('11', 'joyce', '40', '2025-01-01', '2026-09-30', 500000, 3, 21, '2026-09-30', 'Bought a house'),
  ('12', 'salma', '81', '2025-12-29', '2026-12-28', 100000, 3, 0, null, null);

insert into public.tenancies (id, unit_id, tenant_id, start_on, end_on, monthly_rent, months_per_payment, moved_out_on, move_out_reason)
select ('c0000000-0000-4000-8000-0000000000' || n)::uuid, ('b0000000-0000-4000-8000-0000000000' || unit)::uuid, person.id,
  start_on, end_on, rent, months, moved_out_on, reason
from stays join person on person.key = tenant;

-- One confirmed payment on the first day of each paid period.
insert into public.payments (tenancy_id, amount, method, reference, paid_on, status, recorded_by, created_at, answered_at)
select t.id, t.monthly_rent * t.months_per_payment, 'M-Pesa',
  'SAMPLE-' || lpad((row_number() over (order by t.start_on, t.id, month))::text, 4, '0'),
  (t.start_on + make_interval(months => month))::date, 'confirmed', t.tenant_id,
  t.start_on + make_interval(months => month), t.start_on + make_interval(months => month)
from stays s join public.tenancies t on right(t.id::text, 2) = s.n
cross join lateral generate_series(0, s.paid_months - 1, s.months) as month;

-- Salma paid four times, so the contract and the paid time both ended yesterday, and Joseph's first page asks "Has Salma moved out?".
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
join public.profiles o on o.id = p.owner_id join public.profiles r on r.id = t.tenant_id;
insert into public.signatures (contract_id, signer_id, signed_at)
select c.id, signer, t.start_on - interval '3 days'
from public.contracts c join public.tenancies t on t.id = c.tenancy_id
join public.units u on u.id = t.unit_id join public.properties p on p.id = u.property_id
cross join lateral (values (t.tenant_id), (p.owner_id)) as s (signer);

-- The hashes belong to random links that nobody has.
insert into public.viewings (id, unit_id, visitor_name, visitor_phone, visit_on, visit_at, status, link_hash) values
  ('e0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000040', 'Daudi (sample)', '0700 000 005', '2026-12-27', '10:00', 'accepted', encode(extensions.gen_random_bytes(32), 'hex')),
  ('e0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000040', 'Grace (sample)', '0700 000 006', '2027-01-09', '10:00', 'waiting', encode(extensions.gen_random_bytes(32), 'hex'));
insert into public.applications (unit_id, applicant_id, viewing_id, move_in_on, people)
select 'b0000000-0000-4000-8000-000000000040', id, 'e0000000-0000-4000-8000-000000000001', '2027-01-15', 3 from person where key = 'daudi';

insert into public.costs (property_id, unit_id, type, amount, spent_on, note)
select p.id, u.id, v.type, v.amount, v.spent_on::date, v.note
from (values
  ('Sinza Rooms', null, 'repairs', 200000, '2025-09-17', 'Water pipes'),
  ('Sinza Rooms', 'Room 1', 'repairs', 180000, '2026-07-08', 'New door and lock'),
  ('Sinza Rooms', null, 'repairs', 350000, '2026-11-18', 'Electric wiring'),
  ('Mbezi House', null, 'repairs', 900000, '2025-08-12', 'Roof'),
  ('Mbezi House', null, 'repairs', 250000, '2026-10-14', 'Paint before the new tenant'),
  ('Kigamboni House', null, 'water', 400000, '2025-06-09', 'Water tank'),
  ('Kigamboni House', null, 'water', 300000, '2026-05-20', 'Water pump'),
  ('Kigamboni House', null, 'repairs', 150000, '2026-11-05', 'Gate'),
  ('Tegeta House', null, 'repairs', 600000, '2025-05-06', 'Kitchen'),
  ('Tegeta House', null, 'repairs', 750000, '2026-11-10', 'Paint and floors before the next tenant'),
  ('Mikocheni Apartment', null, 'repairs', 100000, '2026-10-02', 'Kitchen tap')
) as v (property, unit, type, amount, spent_on, note)
join public.properties p on p.name = v.property left join public.units u on u.property_id = p.id and u.name = v.unit
union all
select 'a0000000-0000-4000-8000-000000000003', null, 'security', 30000, day::date, 'Night guard'
from generate_series(timestamp '2025-01-28', timestamp '2026-12-28', interval '1 month') as day;

drop view person;
drop table people, stays;
