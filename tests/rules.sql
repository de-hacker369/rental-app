-- Tries to break every rule in the database, as each person.
-- It always ends with an error on purpose: the error is the report, and it undoes everything the test did.
-- "wanted" is the number of rows, or a part of the refusal message.
do $test$
declare
  c record;
  id uuid;
  q text;
  got text;
  n int;
  total int := 0;
  failed text := '';
begin
  for c in select * from (values
    -- 1. The terms of a tenancy never change
    (101, 'owner', 'update tenancies set monthly_rent = 1 where id = {t05}', 'permission denied'),
    (102, 'server', 'update tenancies set monthly_rent = 1 where id = {t05}', 'Only "Moved out"'),
    (103, 'server', 'update tenancies set start_on = ''2026-10-02'' where id = {t05}', 'Only "Moved out"'),
    (104, 'server', 'update tenancies set months_per_payment = 6 where id = {t05}', 'Only "Moved out"'),
    (105, 'owner', 'update tenancies set still_living_on = ''2026-12-29'' where id = {t02}', 'permission denied'),
    (106, 'owner', 'update tenancies set moved_out_on = ''2026-12-29'' where id = {t02}', 'permission denied'),
    (107, 'rehema', 'update tenancies set moved_out_on = ''2026-12-29'', move_out_reason = ''x'' where id = {t05}', 'permission denied'),
    (108, 'owner2', 'select from mark_moved_out({t05}, ''2026-12-31'', ''x'') a where a = ''gone''', '1'),
    (109, 'server', 'update tenancies set moved_out_on = ''2099-01-01'', move_out_reason = ''x'' where id = {t02}', 'future'),
    (110, 'server', 'update tenancies set moved_out_on = null, move_out_reason = null where id = {t11}', 'has ended'),
    -- 2. A sent payment
    (201, 'rehema', 'update payments set amount = 1 where id = {pay}', 'permission denied'),
    (202, 'rehema', 'update payments set status = ''confirmed'' where id = {pay}', '0'),
    (203, 'owner', 'update payments set amount = 1 where id = {pay}', 'permission denied'),
    (204, 'server', 'update payments set amount = 1 where id = {pay}', 'cannot be changed'),
    (205, 'server', 'update payments set paid_on = ''2026-12-28'' where id = {pay}', 'cannot be changed'),
    (206, 'server', 'update payments set reference = ''X'' where id = {pay}', 'cannot be changed'),
    (207, 'owner', 'update payments set status = ''not received'' where id = {pay}', 'payment_needs_reason'),
    (208, 'owner2', 'update payments set status = ''confirmed'' where id = {pay}', '0'),
    (209, 'rehema', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t05}, 5, ''Bank'', ''X'', ''2026-12-29'')', 'one_waiting_payment'),
    (210, 'owner', 'update payments set status = ''not received'', reason = ''Not in my account'' where id = {pay}', '1'),
    (211, 'owner', 'update payments set status = ''confirmed'', reason = null where id = {pay}', 'answered once'),
    (212, 'rehema', 'select from payments where id = {pay} and reason = ''Not in my account''', '1'),
    (213, 'rehema', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t05}, 5, ''Bank'', ''X'', ''2026-12-29'')', '1'),
    (214, 'rehema', 'select from payments where tenancy_id = {t05} and amount = 5 and status = ''waiting''', '1'),
    (215, 'owner', 'update payments set status = ''confirmed'' where tenancy_id = {t05} and amount = 5', '1'),
    (216, 'rehema', 'insert into payments (tenancy_id, amount, method, reference, paid_on, status) values ({t05}, 5, ''Bank'', ''X'', ''2026-12-29'', ''confirmed'')', 'permission denied'),
    (217, 'rehema', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t04}, 5, ''Bank'', ''X'', ''2026-12-29'')', 'Old rent is only for'),
    (218, 'owner', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t04}, 5, ''Bank'', ''X'', ''2026-12-29'')', 'Old rent is only for'),
    (219, 'asha', 'insert into payments (tenancy_id, amount, method, paid_on) values ({t01}, 5, ''Bank'', ''2026-12-29'')', 'payment_needs_reference'),
    -- The same payment never counts twice, also from a second phone after the owner answered. One that was not received can be sent again
    (220, 'rehema', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t05}, 5, ''Bank'', '' x'', ''2026-12-29'')', 'same_other_payment'),
    (221, 'rehema', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t05}, 450000, ''M-Pesa'', ''SAMPLE-1107'', ''2026-12-29'')', '1'),
    (222, 'owner', 'update payments set status = ''confirmed'' where tenancy_id = {t05} and status = ''waiting''', '1'),
    (223, 'owner', 'update payments set status = ''confirmed'' where tenancy_id = {t05} and status = ''waiting''', '0'),
    (224, 'rehema', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t05}, 9, ''M-Pesa'', ''sample 1107'', ''2026-12-28'')', '1'),
    (225, 'owner', 'update payments set status = ''not received'', reason = ''x'' where tenancy_id = {t05} and status = ''waiting''', '1'),
    (226, 'rehema', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t05}, 9, ''M-Pesa'', ''sample-11 07'', ''2026-12-28'')', 'same_mobile_payment'),
    (227, 'rehema', 'insert into payments (tenancy_id, amount, method, reference, paid_on, receipt_path) values ({t05}, 9, ''M-Pesa'', ''NEW'', ''2026-12-28'', ''c0000000-0000-4000-8000-000000000005/none.jpg'')', 'receipt photo is missing'),
    (228, 'rehema', 'insert into payments (id, tenancy_id, amount, method, reference, paid_on) values ({pay}, {t05}, 9, ''M-Pesa'', ''NEW'', ''2026-12-28'')', 'payments_pkey'),
    -- 3. Corrections
    (301, 'owner', 'insert into payments (tenancy_id, amount, method, paid_on, corrects) select tenancy_id, 100000, method, paid_on, id from payments where {newest}', 'payment_needs_reason'),
    (302, 'owner', 'insert into payments (tenancy_id, amount, method, paid_on, corrects, reason) select {t05}, 100000, method, paid_on, id, ''x'' from payments where {newest}', 'same tenancy'),
    (303, 'server', 'insert into payments (tenancy_id, amount, method, paid_on, corrects, reason, recorded_by) select {t05}, 100000, method, paid_on, id, ''x'', recorded_by from payments where {newest}', 'same tenancy'),
    (304, 'baraka', 'insert into payments (tenancy_id, amount, method, paid_on, corrects, reason) select tenancy_id, 100000, method, paid_on, id, ''x'' from payments where {newest}', 'row-level security'),
    (305, 'owner', 'insert into payments (tenancy_id, amount, method, paid_on, corrects, reason) select tenancy_id, 100000, method, paid_on, id, ''Typed wrongly'' from payments where {newest}', '1'),
    (306, 'owner', 'insert into payments (tenancy_id, amount, method, paid_on, corrects, reason) select tenancy_id, 90000, method, paid_on, id, ''x'' from payments where {newest}', 'Already corrected'),
    (307, 'owner', 'insert into payments (tenancy_id, amount, method, paid_on, corrects, reason) select tenancy_id, 0, method, paid_on, id, ''Never came'' from payments where corrects is not null', '1'),
    (308, 'baraka', 'select from payments where corrects is not null', '2'),
    (309, 'baraka', 'select from payments where tenancy_id = {t04}', '3'),
    -- 4. Nothing disappears
    (401, 'owner', 'delete from properties where id = {mbezi}', 'violates foreign key'),
    (402, 'owner', 'delete from units where id = {u33}', 'violates foreign key'),
    (403, 'admin', 'delete from auth.users where id = {rehema}', 'violates foreign key'),
    (404, 'admin', 'delete from auth.users where id = {owner}', 'violates foreign key'),
    (405, 'owner', 'delete from payments where id = {pay}', 'permission denied'),
    (406, 'server', 'delete from payments where id = {pay}', 'never deleted'),
    (407, 'server', 'delete from contracts where tenancy_id = {t05}', 'never deleted'),
    (408, 'server', 'delete from tenancies where id = {t05}', 'never deleted'),
    (409, 'owner', 'update contracts set terms = ''{}'' where tenancy_id = {t05}', 'permission denied'),
    (4090, 'server', 'update contracts set terms = ''{}'' where tenancy_id = {t05}', 'never changed'),
    (410, 'server', 'update signatures set signed_at = now() where signer_id = {rehema}', 'cannot be changed'),
    (411, 'owner', 'with h as (insert into properties (name, type, area) values (''New'', ''house'', ''x'') returning id) select from h', '1'),
    (412, 'owner', 'delete from properties where name = ''New''', '1'),
    -- 5. After moving out
    (501, 'joyce', 'select from tenancies where home_name = ''Tegeta House'' and unit_name = ''Whole house''', '1'),
    (502, 'joyce', 'select from payments', '7'),
    (503, 'joyce', 'select from contracts', '1'),
    (504, 'joyce', 'select from property_locations', '0'),
    (505, 'joyce', 'select from phone_numbers where person_id <> {joyce}', '0'),
    (506, 'joyce', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t11}, 5, ''Bank'', ''X'', ''2026-12-29'')', 'so nothing can be sent'),
    (507, 'owner', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t11}, 5, ''Bank'', ''X'', ''2026-12-29'')', 'more than what is still owed'),
    (508, 'musa', 'select from properties where name = ''Sinza Rooms''', '0'),
    (509, 'musa', 'select from tenancies where home_name = ''Sinza Rooms'' and unit_name = ''Room 3''', '1'),
    (510, 'rehema', 'select from phone_numbers where person_id = {owner}', '1'),
    (510.1, 'rehema', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t05}, 5, ''Bank'', ''W'', ''2026-12-29'')', '1'),
    (510.11, 'admin', 'update private.settings set app_day = ''2027-04-01''', '1'),
    (510.12, 'server', 'update tenancies set moved_out_on = ''2027-04-01'', move_out_reason = ''Test'' where id = {t05}', 'waits for an answer'),
    (510.2, 'owner', 'update payments set status = ''not received'', reason = ''x'' where tenancy_id = {t05} and status = ''waiting''', '1'),
    (510.4, 'server', 'update tenancies set moved_out_on = ''2027-02-27'', move_out_reason = ''Test'' where id = {t05}', 'paid for longer'),
    (511, 'server', 'update tenancies set moved_out_on = ''2027-04-01'', move_out_reason = ''Test'' where id = {t05}', '1'),
    (512, 'rehema', 'select from phone_numbers where person_id = {owner}', '0'),
    (513, 'rehema', 'select from property_locations', '0'),
    (514, 'rehema', 'select from tenancies where home_name = ''Sinza Rooms'' and move_out_reason = ''Test''', '1'),
    (515, 'admin', 'update private.settings set app_day = ''2026-12-29''', '1'),
    -- 6. The role
    (601, 'admin', 'insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values (''f0000000-0000-4000-8000-000000000001'', ''cheat@example.com'', ''{"role":"owner","name":"Cheat"}'', ''{}'')', '1'),
    (602, 'server', 'select from profiles where name = ''Cheat'' and role = ''tenant''', '1'),
    (603, 'rehema', 'update profiles set role = ''owner'' where id = {rehema}', 'permission denied'),
    (604, 'rehema', 'update profiles set name = ''New name'' where id = {rehema}', '1'),
    (605, 'rehema', 'update profiles set name = ''x'' where id = {owner}', '0'),
    (606, 'rehema', 'insert into properties (name, type, area) values (''Mine'', ''house'', ''x'')', 'row-level security'),
    -- 7. One listed room does not show the others
    (701, 'visitor', 'select id from units where property_id = {sinza}', '0'),
    (702, 'owner', 'update units set on_public_list = true where id = {u32}', 'Someone lives here'),
    (703, 'owner', 'update units set on_public_list = true where id = {u33}', '1'),
    (704, 'visitor', 'select id from properties where id = {sinza}', '1'),
    (705, 'visitor', 'select id from units where property_id = {sinza}', '1'),
    (706, 'visitor', 'select id from units where id = {u33}', '1'),
    (707, 'juma', 'select id from units where property_id = {sinza}', '1'),
    (708, 'visitor', 'select from tenancies', 'permission denied'),
    (709, 'neema', 'select from tenancies', '1'),
    -- Costs, and other people's money
    (801, 'owner', 'select from costs', '34'),
    (802, 'owner2', 'select from costs', '1'),
    (803, 'rehema', 'select from costs', '0'),
    (804, 'visitor', 'select from costs', 'permission denied'),
    (805, 'rehema', 'insert into costs (property_id, type, amount, spent_on) values ({sinza}, ''repairs'', 1, ''2026-12-01'')', 'row-level security'),
    (806, 'owner2', 'insert into costs (property_id, type, amount, spent_on) values ({sinza}, ''repairs'', 1, ''2026-12-01'')', 'row-level security'),
    (807, 'owner', 'insert into costs (property_id, unit_id, type, amount, spent_on) values ({mbezi}, {u33}, ''repairs'', 1, ''2026-12-01'')', 'violates foreign key'),
    (808, 'owner', 'update costs set amount = 2 where note = ''Roof''', '1'),
    (809, 'owner', 'delete from costs where note = ''Roof''', '1'),
    (850, 'owner', 'insert into costs (id, property_id, type, amount, spent_on) values (''f0000000-0000-4000-8000-000000000001'', {sinza}, ''repairs'', 1, ''2026-12-01'')', '1'),
    (851, 'owner', 'insert into costs (id, property_id, type, amount, spent_on) values (''f0000000-0000-4000-8000-000000000001'', {sinza}, ''repairs'', 1, ''2026-12-01'')', 'costs_pkey'),
    (852, 'owner', 'insert into costs (property_id, type, amount, spent_on) select {sinza}, ''repairs'', 1, private.today() + 1', 'in the future'),
    (853, 'owner', 'insert into costs (property_id, type, amount, spent_on) select {sinza}, ''repairs'', 1, private.today()', '1'),
    (854, 'owner', 'update costs set spent_on = private.today() + 1 where note = ''Gate''', 'in the future'),
    (855, 'server', 'insert into costs (property_id, type, amount, spent_on) select {sinza}, ''repairs'', 1, private.today() + 1', 'in the future'),
    (856, 'owner2', 'update costs set amount = 1', '1'),
    (857, 'owner2', 'delete from costs where property_id = {sinza}', '0'),
    (858, 'rehema', 'update costs set amount = 1', '0'),
    (859, 'visitor', 'delete from costs', 'permission denied'),
    -- Rent is paid for 3, 6 or 12 months, never for 1
    (861, 'owner', 'update units set months_per_payment = 1 where id = {u40}', 'months_per_payment_check'),
    (862, 'owner', 'insert into units (property_id, name, monthly_rent, months_per_payment) values ({sinza}, ''Room 9'', 1000, 1)', 'months_per_payment_check'),
    (863, 'server', 'insert into tenancies (unit_id, tenant_id, start_on, end_on, monthly_rent, months_per_payment) values ({u40}, {joyce}, ''2027-02-01'', ''2028-01-31'', 500000, 1)', 'months_per_payment_check'),
    (810, 'owner2', 'select from payments', '0'),
    (811, 'owner2', 'update units set property_id = {sinza}', 'permission denied'),
    -- Counting log in tries: only the app's server
    (901, 'visitor', 'select start_login_try(''x'', ''x'')', 'permission denied'),
    (902, 'owner', 'select start_login_try(''x'', ''x'')', 'permission denied'),
    (903, 'rehema', 'select forget_login_try(1, true)', 'permission denied'),
    (904, 'owner', 'select from private.login_tries', 'permission denied'),
    (905, 'visitor', 'delete from private.login_tries', 'permission denied'),
    (906, 'server', 'select start_login_try(''x'', ''x'')', '1'),
    -- Adding a property, and the photos that come before it
    (1030, 'owner', 'select add_property({new}, {rooms}, ''{}'')', '1'),
    (1002, 'rehema', 'select add_property({new}, {rooms}, ''{}'')', 'row-level security'),
    (1003, 'visitor', 'select add_property({new}, {rooms}, ''{}'')', 'permission denied'),
    (1004, 'owner', 'select add_property({new}, {rooms} || {rooms}, ''{}'')', 'duplicate key'),
    (1005, 'owner', 'select add_property({new}, ''[]'', ''{}'')', '1 to 50 rooms'),
    (1006, 'owner', 'select add_property({new} || ''{"google_maps_link": "https://evil.example"}'', {rooms}, ''{}'')', 'violates check constraint'),
    (1007, 'owner', 'select add_property({new}, {rooms}, array[''eeeeeeee-0000-4000-8000-000000000001/11111111-1111-4111-8111-111111111111.jpg''])', 'A photo is missing'),
    (1008, 'owner2', 'select add_property({new} || jsonb_build_object(''id'', {sinza}::text), {rooms}, ''{}'')', 'duplicate key'),
    (1009, 'owner2', 'insert into photo_folders (id) values ({sinza})', 'row-level security'),
    (1010, 'rehema', 'insert into photo_folders (id) values (gen_random_uuid())', 'row-level security'),
    (1011, 'visitor', 'insert into photo_folders (id) values (gen_random_uuid())', 'permission denied'),
    (1012, 'owner', 'insert into photo_folders (id) values (''eeeeeeee-0000-4000-8000-000000000002'')', '1'),
    (1013, 'owner2', 'select from photo_folders where id = ''eeeeeeee-0000-4000-8000-000000000002''', '0'),
    (1014, 'owner2', 'delete from photo_folders where id = ''eeeeeeee-0000-4000-8000-000000000002''', '0'),
    (1015, 'owner2', 'insert into properties (id, name, type, area) values (''eeeeeeee-0000-4000-8000-000000000002'', ''Taken'', ''house'', ''x'')', 'row-level security'),
    (1016, 'owner', 'insert into photo_folders (id, owner_id) values (gen_random_uuid(), {rehema})', 'permission denied'),
    (1017, 'owner2', 'insert into storage.objects (bucket_id, name, owner_id) values (''house-photos'', ''eeeeeeee-0000-4000-8000-000000000002/x.jpg'', ''x'')', 'row-level security'),
    (1018, 'owner2', 'insert into storage.objects (bucket_id, name, owner_id) values (''house-photos'', ''a0000000-0000-4000-8000-000000000003/x.jpg'', ''x'')', 'row-level security'),
    (1019, 'owner', 'insert into photos (property_id, path) values ({sinza}, ''https://evil.example/x.jpg'')', 'violates check constraint'),
    (1020, 'owner', 'insert into photos (property_id, path) values ({sinza}, ''a0000000-0000-4000-8000-000000000001/11111111-1111-4111-8111-111111111111.jpg'')', 'violates check constraint'),
    (1021, 'owner2', 'insert into photos (property_id, path) values ({sinza}, ''/photos/sinza-rooms.jpg'')', 'row-level security'),
    (1022, 'owner2', 'delete from photos where property_id = {sinza}', '0'),
    (1023, 'owner2', 'update units set on_public_list = true where property_id = {sinza}', '0'),
    (1024, 'owner2', 'update properties set name = ''Mine'' where id = {sinza}', '0'),
    (1025, 'rehema', 'update units set monthly_rent = 1 where property_id = {sinza}', '0'),
    (1026, 'rehema', 'delete from photos where property_id = {sinza}', '0'),
    -- Editing a property
    (1100, 'owner', 'update units set monthly_rent = 160000 where id = {u32}', 'the rent stays'),
    (1101, 'owner', 'update units set months_per_payment = 6 where id = {u32}', 'the rent stays'),
    (1102, 'server', 'update units set monthly_rent = 1 where id = {u32}', 'the rent stays'),
    (1103, 'owner', 'update units set monthly_rent = 550000, months_per_payment = 6 where id = {u40}', '1'),
    (1104, 'owner', 'update units set name = ''Blue room'', bedrooms = 2 where id = {u32}', '1'),
    (1105, 'owner2', 'update units set monthly_rent = 1 where id = {u40}', '0'),
    (1106, 'owner', 'update units set created_at = now() where id = {u40}', 'permission denied'),
    (1110, 'owner', 'insert into units (property_id, name, monthly_rent, months_per_payment) values ({sinza}, ''Room 4'', 150000, 3)', '1'),
    (1111, 'owner', 'insert into units (property_id, name, monthly_rent, months_per_payment) values ({sinza}, ''Room 5'', 150000, 1)', 'violates check constraint'),
    (1112, 'owner', 'insert into units (property_id, name, monthly_rent, months_per_payment) values ({mbezi}, ''Room 2'', 150000, 3)', 'cannot have another room'),
    (1113, 'owner2', 'insert into units (property_id, name, monthly_rent, months_per_payment) values ({sinza}, ''Room 6'', 150000, 3)', 'row-level security'),
    (1114, 'rehema', 'insert into units (property_id, name, monthly_rent, months_per_payment) values ({sinza}, ''Room 7'', 150000, 3)', 'row-level security'),
    (1115, 'owner2', 'delete from units where property_id = {sinza}', '0'),
    (1116, 'owner', 'delete from units where id = {u32}', 'violates'),
    (1117, 'owner', 'delete from units where property_id = {sinza} and name = ''Room 4''', '1'),
    (1118, 'owner', 'delete from units where id = {u40}', 'asked to rent'),
    (1120, 'owner', 'select from edit_property({edit}) as saved where saved', '1'),
    (1121, 'owner2', 'select from edit_property({edit}) as saved where saved', '0'),
    (1122, 'rehema', 'select from edit_property({edit}) as saved where saved', '0'),
    (1123, 'visitor', 'select edit_property({edit})', 'permission denied'),
    (1124, 'owner', 'select edit_property({edit} || ''{"type": "house"}'')', 'cannot become rooms'),
    (1125, 'owner', 'select edit_property({edit} || ''{"google_maps_link": "https://evil.example"}'')', 'violates check constraint'),
    (1126, 'owner', 'select from tenancies where id = {t05} and home_name = ''Sinza Rooms''', '1'),
    (1130, 'owner', 'select save_photos({sinza}, array[''/photos/sinza-rooms.jpg'', ''a0000000-0000-4000-8000-000000000003/11111111-1111-4111-8111-111111111111.jpg''])', 'A photo is missing'),
    (1131, 'owner2', 'select from save_photos({sinza}, ''{}'') as saved where saved', '0'),
    (1132, 'rehema', 'select from save_photos({sinza}, ''{}'') as saved where saved', '0'),
    (1133, 'visitor', 'select save_photos({sinza}, ''{}'')', 'permission denied'),
    (1134, 'owner', 'select from photos where property_id = {sinza}', '1'),
    (1135, 'owner', 'select from save_photos({sinza}, ''{}'') as saved where saved', '1'),
    (1140, 'owner', 'delete from properties where id = {sinza}', 'violates'),
    (1141, 'owner2', 'delete from properties where id = {sinza}', '0'),
    (1142, 'owner', 'delete from properties where id = {tegeta}', 'asked to rent'),
    (1143, 'owner', 'select add_property({new} || ''{"id": "eeeeeeee-0000-4000-8000-000000000009"}'', {rooms}, ''{}'')', '1'),
    (1144, 'owner', 'delete from units where property_id = ''eeeeeeee-0000-4000-8000-000000000009''', 'The last room stays'),
    (1145, 'owner2', 'select from delete_property(''eeeeeeee-0000-4000-8000-000000000009'') as gone where gone', '0'),
    (1146, 'visitor', 'select delete_property(''eeeeeeee-0000-4000-8000-000000000009'')', 'permission denied'),
    (1147, 'owner', 'select from delete_property(''eeeeeeee-0000-4000-8000-000000000009'') as gone where gone', '1'),
    (1148, 'owner', 'select from photo_folders where id = ''eeeeeeee-0000-4000-8000-000000000009''', '1'),
    (1149, 'owner', 'insert into units (property_id, name, monthly_rent, months_per_payment, created_at) values ({sinza}, ''Room 8'', 150000, 3, ''2020-01-01'')', 'permission denied'),
    -- "Near this home": only the five ticks, only the owner. An older app that sends no ticks changes none
    (1200, 'visitor', 'select near from properties where id = {tegeta} and cardinality(near) = 5', '1'),
    (1201, 'owner', 'select from edit_property({edit} || ''{"near": ["school"]}'') as saved where saved', '1'),
    (1202, 'owner', 'select from edit_property({edit}) as saved where saved', '1'),
    (1203, 'owner', 'select from properties where id = {sinza} and near = ''{school}''', '1'),
    (1204, 'owner', 'select edit_property({edit} || ''{"near": ["beach"]}'')', 'near_is_known'),
    (1205, 'owner2', 'update properties set near = ''{}'' where id = {sinza}', '0'),
    (1206, 'rehema', 'update properties set near = ''{}'' where id = {sinza}', '0'),
    (1207, 'visitor', 'update properties set near = ''{}''', 'permission denied'),
    (1208, 'owner', 'select add_property({new} || ''{"id": "eeeeeeee-0000-4000-8000-00000000000b", "near": ["shops", "bus stop"]}'', {rooms}, ''{}'')', '1'),
    (1209, 'owner', 'select from properties where id = ''eeeeeeee-0000-4000-8000-00000000000b'' and cardinality(near) = 2', '1'),
    -- Amina and Joseph never see each other's tenants, money or private details
    (1220, 'joseph', 'select from tenancies', '1'),
    (1221, 'joseph', 'select from payments', '4'),
    (1222, 'joseph', 'select from costs', '0'),
    (1223, 'joseph', 'select from property_locations', '1'),
    (1224, 'joseph', 'select from viewings', '0'),
    (1225, 'joseph', 'select from phone_numbers', '2'),
    (1226, 'joseph', 'update units set monthly_rent = 1 where id = {u40}', '0'),
    (1227, 'joseph', 'select from contracts', '1'),
    (1228, 'owner', 'select from tenancies where tenant_id = {salma}', '0'),
    (1229, 'owner', 'select from payments where amount = 300000', '0'),
    (1230, 'owner', 'select from profiles where name in (''Salma (sample)'', ''Joseph (sample)'')', '0'),
    (1231, 'owner', 'select from property_locations where property_id = {temeke}', '0'),
    (1232, 'owner', 'update properties set name = ''Mine'' where id = {temeke}', '0'),
    (1233, 'owner', 'select from units where property_id = {temeke}', '3'),
    (1234, 'salma', 'select from tenancies', '1'),
    (1235, 'salma', 'select from profiles', '2'),
    (1236, 'salma', 'select from phone_numbers', '2'),
    (1237, 'salma', 'select from costs', '0'),
    (1238, 'visitor', 'select id from units where property_id = {temeke}', '3'),
    (1239, 'visitor', 'select owner_id from properties', 'permission denied')
  ) as v (nr, who, sql, wanted) order by nr loop
    total := total + 1;
    q := c.sql;
    q := replace(q, '{new}', '''{"id": "eeeeeeee-0000-4000-8000-000000000001", "name": "New Rooms", "type": "rooms", "area": "Sinza", "google_maps_link": "https://maps.app.goo.gl/x"}''::jsonb');
    q := replace(q, '{edit}', '''{"id": "a0000000-0000-4000-8000-000000000003", "name": "Sinza Garden", "type": "rooms", "area": "Sinza", "google_maps_link": "https://maps.app.goo.gl/new"}''::jsonb');
    q := replace(q, '{tegeta}', '''a0000000-0000-4000-8000-000000000004''');
    q := replace(q, '{temeke}', '''a0000000-0000-4000-8000-000000000008''');
    q := replace(q, '{rooms}', '''[{"name": "Room 1", "bedrooms": 1, "bathrooms": 1, "parking": false, "monthly_rent": 150000, "months_per_payment": 3, "on_public_list": false}]''::jsonb');
    q := replace(q, '{newest}', 'id = (select p.id from payments p where p.tenancy_id = {t04} and p.corrects is null order by p.paid_on desc limit 1)');
    q := regexp_replace(q, '\{t(\d\d)\}', '''c0000000-0000-4000-8000-0000000000\1''', 'g');
    q := regexp_replace(q, '\{u(\d\d)\}', '''b0000000-0000-4000-8000-0000000000\1''', 'g');
    q := replace(replace(q, '{mbezi}', '''a0000000-0000-4000-8000-000000000001'''), '{sinza}', '''a0000000-0000-4000-8000-000000000003''');
    q := replace(q, '{pay}', '''d0000000-0000-4000-8000-000000000001''');
    select replace(replace(replace(replace(q, '{rehema}', max(quote_literal(u.id)) filter (where email like 'rehema@%')),
      '{owner}', max(quote_literal(u.id)) filter (where email like 'owner@%')),
      '{salma}', max(quote_literal(u.id)) filter (where email like 'salma@%')),
      '{joyce}', max(quote_literal(u.id)) filter (where email like 'joyce@%')) into q from auth.users u;
    select u.id into id from auth.users u where email = c.who || '@example.com';
    begin
      perform set_config('request.jwt.claims', case when id is null then '{}' else json_build_object('sub', id, 'role', 'authenticated')::text end, true);
      perform set_config('role', case c.who when 'admin' then 'none' when 'server' then 'service_role' when 'visitor' then 'anon' else 'authenticated' end, true);
      execute q;
      get diagnostics n = row_count;
      got := n::text;
    exception when others then got := sqlerrm;
    end;
    perform set_config('role', 'none', true);
    if not (case when c.wanted ~ '^\d+$' then got = c.wanted else position(c.wanted in got) > 0 end) then
      failed := failed || format(E'\n%s %s: wanted "%s", got "%s"', c.nr, c.who, c.wanted, got);
    end if;
  end loop;
  raise exception 'REPORT: % checks, % failed%', total, (length(failed) - length(replace(failed, E'\n', ''))), failed;
end $test$;
