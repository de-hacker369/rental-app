-- "I am staying" and "I want to leave", the last day, parts and the home on the public list, step by step, as each person. Fake data on the practice copy only.
-- Like visits.sql, it always ends with an error on purpose: the error is the report, and it undoes everything the test did.
do $test$
declare
  c record;
  id uuid;
  q text;
  got text;
  total int := 0;
  failed text := '';
begin
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data) select ('91000000-0000-4000-8000-00000000000' || n)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'new' || n || '@example.com', '{"name": "New"}' from generate_series(1, 3) n;
  insert into public.phone_numbers select ('91000000-0000-4000-8000-00000000000' || n)::uuid, '0711 000 00' || n from generate_series(1, 3) n;

  delete from private.visit_tries;
  for c in select * from (values
    -- 1. Who can answer. Asha is paid until 31 May 2027
    (101, 'visitor', 'select app_day()', '2026-12-29'),
    (102, 'asha', 'select app_day()', '2026-12-29'),
    (103, 'visitor', 'select app_day from private.settings', 'permission denied'),
    (104, 'visitor', 'select stay_or_leave({t01}, ''2027-02-28'')', 'permission denied'),
    (105, 'owner', 'select stay_or_leave({t01}, ''2027-02-28'')', 'gone'),
    (106, 'owner2', 'select stay_or_leave({t01}, ''2027-02-28'')', 'gone'),
    (107, 'joseph', 'select stay_or_leave({t01}, ''2027-02-28'')', 'gone'),
    (108, 'baraka', 'select stay_or_leave({t01}, ''2027-02-28'')', 'gone'),
    (109, 'asha', 'select stay_or_leave({t01}, ''2026-12-28'')', 'day'),
    (110, 'asha', 'select stay_or_leave({t01}, ''2027-06-01'')', 'later'), -- sent straight to the database
    (111, 'asha', 'select stay_or_leave({t01}, ''2030-01-01'')', 'later'),
    (112, 'asha', 'select stay_or_leave({t06}, ''2027-02-28'')', 'gone'),
    (113, 'asha', 'insert into stay_answers (tenancy_id, last_on) values ({t01}, ''2027-06-30'')', 'permission denied'),
    (114, 'server', 'insert into stay_answers (tenancy_id, last_on) values ({t01}, ''2027-06-30'')', 'permission denied'),
    (115, 'owner', 'update units set on_public_list = true where id = {u10}', 'Someone lives here'),
    (116, 'asha', 'select stay_or_leave({t01}, ''2027-02-28'')', 'done'),
    (117, 'asha', 'select stay_or_leave({t01}, ''2027-02-28'')', 'done'), -- the second tap
    (118, 'admin', 'select count(*) from stay_answers', '1'),
    (119, 'asha', 'select count(*) from stay_answers', '1'),
    (120, 'owner', 'select count(*) from stay_answers', '1'),
    (121, 'baraka', 'select count(*) from stay_answers', '0'),
    (122, 'joseph', 'select count(*) from stay_answers', '0'),
    (123, 'owner2', 'select count(*) from stay_answers', '0'),
    (124, 'visitor', 'select count(*) from stay_answers', 'permission denied'),
    (125, 'asha', 'update stay_answers set last_on = null', 'permission denied'),
    (126, 'asha', 'delete from stay_answers', 'permission denied'),
    (127, 'admin', 'update stay_answers set full_rent = true', 'never changed'),
    (128, 'admin', 'delete from stay_answers', 'never deleted'),
    -- 2. The home of someone who leaves: on the public list, visits and applications, and nobody can be accepted yet
    (201, 'admin', 'select free_from from units where id = {u10}', '2027-03-01'),
    (202, 'owner', 'update units set free_from = ''2026-12-29'', on_public_list = true where id = {u10}', ''),
    (203, 'visitor', 'select free_from from units where id = {u10}', '2027-03-01'), -- nobody types another day
    (204, 'server', 'select ask_visit({ta}, {u10}, ''Lulu'', ''0711 000 009'', ''2027-01-08'', ''10:00'', ''c1'')', 'saved'),
    (205, 'owner', 'select answer_visit((select id from viewings where visitor_name = ''Lulu''), true)', 'done'),
    (206, 'visitor', 'select read_visit({ta}) ->> ''state''', 'accepted'),
    (207, 'visitor', 'select read_visit({ta})::text ilike ''%asha%''', 'false'), -- a guest never reads who leaves
    (208, 'new1', 'select send_application(''visit'', {ta}, ''2027-02-28'', 1, 600000, 6, null, null)', 'day'),
    (209, 'new1', 'select send_application(''visit'', {ta}, ''2027-03-01'', 1, 600000, 6, null, null)', 'sent'),
    (210, 'owner', 'select accept_application((select a.id from applications a where a.applicant_id = {new1}), {u10})', 'lives there'),
    (211, 'owner', 'update applications set status = ''accepted'' where id = (select a.id from applications a where a.applicant_id = {new1})', 'permission denied'),
    (212, 'owner', 'select mark_moved_out({t01}, ''2026-12-29'', ''x'')', 'day'), -- not before the chosen last day
    (213, 'server', 'update tenancies set moved_out_on = ''2026-12-29'', move_out_reason = ''x'' where id = {t01}', 'can stay longer'),
    (214, 'asha', 'select stay_or_leave({t01}, ''2027-03-31'')', 'done'), -- inside the paid time the day can also move later
    (215, 'admin', 'select status from applications where id = (select a.id from applications a where a.applicant_id = {new1})', 'waiting'), -- the application stays open
    (216, 'admin', 'select free_from from units where id = {u10}', '2027-04-01'),
    -- 3. Staying after all: off the list, and everyone gets a kind answer
    (301, 'asha', 'select stay_or_leave({t01}, null)', 'done'),
    (302, 'asha', 'select stay_or_leave({t01}, null)', 'done'), -- the second tap
    (303, 'admin', 'select count(*) from stay_answers', '3'),
    (304, 'admin', 'select on_public_list::text || coalesce(free_from::text, '' no day'') from units where id = {u10}', 'false no day'),
    (305, 'admin', 'select status || '' '' || closed from applications where id = (select a.id from applications a where a.applicant_id = {new1})', 'declined staying'),
    (306, 'admin', 'select status || '' '' || closed from viewings where visitor_name = ''Lulu''', 'declined staying'),
    (307, 'owner', 'update units set on_public_list = true where id = {u10}', 'Someone lives here'),
    (308, 'owner', 'select mark_moved_out({t01}, ''2026-12-29'', ''x'')', 'day'),
    (309, 'asha', 'select stay_or_leave({t01}, ''2026-12-29'')', 'done'), -- today is the first day one can choose
    (310, 'owner', 'select mark_moved_out({t01}, ''2026-12-29'', ''The tenant chose to leave'')', 'done'), -- paid time is given up
    (311, 'asha', 'select stay_or_leave({t01}, null)', 'out'),
    (312, 'asha', 'select stay_or_leave({t01}, ''2027-01-31'')', 'out'),
    (313, 'owner', 'select undo_moved_out({t01})', 'done'),
    (314, 'admin', 'select coalesce(private.leaving_on({t01})::text, ''nobody leaves'')', 'nobody leaves'), -- after an undo the old answer does not count
    (315, 'asha', 'select stay_or_leave({t01}, ''2027-01-31'')', 'done'), -- and they can choose again
    -- 4. The 3 days to pay. Juma is paid until 31 January 2027, 1,050,000 each 3 months
    (401, 'admin', 'update private.settings set app_day = ''2027-01-31''', ''),
    (402, 'juma', 'select stay_or_leave({t02}, ''2027-02-28'')', 'later'), -- the last paid day: not one day more
    (403, 'admin', 'update private.settings set app_day = ''2027-02-01''', ''),
    (404, 'admin', 'select private.latest_last_day({t02})', '2027-02-28'),
    (405, 'admin', 'update private.settings set app_day = ''2027-02-03''', ''),
    (406, 'admin', 'select private.latest_last_day({t02})', '2027-02-28'),
    (407, 'admin', 'update private.settings set app_day = ''2027-02-04''', ''),
    (408, 'admin', 'select private.latest_last_day({t02})', '2027-02-28'),
    (409, 'admin', 'update private.settings set app_day = ''2027-02-20''', ''),
    (410, 'admin', 'select private.latest_last_day({t02})', '2027-02-28'),
    (411, 'admin', 'update private.settings set app_day = ''2027-02-21''', ''),
    (412, 'admin', 'select private.latest_last_day({t02})', '2027-02-28'),
    (413, 'admin', 'update private.settings set app_day = ''2027-03-01''', ''),
    (414, 'admin', 'select private.latest_last_day({t02})', '2027-03-31'),
    (415, 'admin', 'update private.settings set app_day = ''2027-02-21''', ''),
    (416, 'juma', 'select stay_or_leave({t02}, ''2027-03-01'')', 'later'), -- sent straight to the database
    (417, 'juma', 'select stay_or_leave({t02}, ''2027-04-30'')', 'later'),
    -- 5. Leaving late: only earlier, and only once in each unpaid period
    (501, 'juma', 'select stay_or_leave({t02}, ''2027-02-28'')', 'done'),
    (502, 'juma', 'select stay_or_leave({t02}, ''2027-02-25'')', 'done'),
    (503, 'juma', 'select stay_or_leave({t02}, ''2027-02-26'')', 'later'), -- never later again
    (504, 'admin', 'select private.latest_last_day({t02})', '2027-02-25'),
    (505, 'admin', 'select string_agg(full_rent::text, '' '' order by number) from stay_answers where tenancy_id = {t02}', 'false false'),
    (506, 'juma', 'select stay_or_leave({t02}, null)', 'done'),
    (507, 'juma', 'select stay_or_leave({t02}, ''2027-02-28'')', 'done'), -- the second time in the same unpaid period
    (508, 'admin', 'select full_rent from stay_answers where tenancy_id = {t02} order by number desc limit 1', 'true'),
    (509, 'juma', 'select stay_or_leave({t02}, ''2027-02-27'')', 'done'),
    (510, 'admin', 'select full_rent from stay_answers where tenancy_id = {t02} order by number desc limit 1', 'true'), -- also when the day moves earlier
    (511, 'owner', 'select mark_moved_out({t02}, ''2027-02-21'', ''x'')', 'day'),
    (512, 'admin', 'update private.settings set app_day = ''2027-02-27''', ''),
    (513, 'owner', 'select mark_moved_out({t02}, ''2027-02-27'', ''The tenant chose to leave'')', 'done'),
    (514, 'admin', 'select private.owed_after_leaving({t02})', '350000'), -- after "Moved out" only the month that started
    (515, 'owner', 'select undo_moved_out({t02})', 'done'),
    -- 6. Parts. Neema is paid until 31 January, 150,000 a month
    (601, 'admin', 'update private.settings set app_day = ''2027-02-10''', ''),
    (602, 'admin', 'insert into payments (tenancy_id, amount, method, reference, paid_on, status, recorded_by) select id, 150000, ''M-Pesa'', ''P1'', private.today(), ''confirmed'', tenant_id from tenancies where id = {t03}', ''),
    (603, 'admin', 'select private.full_until({t03})::text || '' '' || private.paid_until({t03})', '2027-01-31 2027-02-28'), -- one month of three
    (604, 'admin', 'select private.latest_last_day({t03})', '2027-02-28'),
    (605, 'admin', 'insert into payments (tenancy_id, amount, method, reference, paid_on, status, recorded_by) select id, 150000, ''M-Pesa'', ''P2'', private.today(), ''confirmed'', tenant_id from tenancies where id = {t03}', ''),
    (606, 'admin', 'select private.full_until({t03})::text || '' '' || private.paid_until({t03})', '2027-01-31 2027-03-31'), -- two months of three
    (607, 'neema', 'select stay_or_leave({t03}, ''2027-04-01'')', 'later'),
    (608, 'neema', 'select stay_or_leave({t03}, ''2027-03-31'')', 'done'), -- really paid, so it is theirs
    (609, 'neema', 'select stay_or_leave({t03}, ''2027-03-15'')', 'done'),
    (610, 'admin', 'insert into payments (tenancy_id, amount, method, reference, paid_on, status, recorded_by) select id, 100000, ''M-Pesa'', ''P3'', private.today(), ''confirmed'', tenant_id from tenancies where id = {t03}', ''),
    (611, 'neema', 'select stay_or_leave({t03}, ''2027-03-31'')', 'later'), -- a new part does not move the day
    (612, 'owner', 'select mark_moved_out({t03}, ''2027-02-10'', ''x'')', 'day'),
    (613, 'admin', 'insert into payments (tenancy_id, amount, method, reference, paid_on, status, recorded_by) select id, 50000, ''M-Pesa'', ''P4'', private.today(), ''confirmed'', tenant_id from tenancies where id = {t03}', ''),
    (614, 'admin', 'select private.full_until({t03})', '2027-04-30'),
    (615, 'neema', 'select stay_or_leave({t03}, ''2027-04-30'')', 'done'), -- the whole period is paid, so it is paid time again
    -- 7. A chosen day after the paid time has passed: full rent again, and a later payment means staying
    (701, 'admin', 'update private.settings set app_day = ''2026-12-29''', ''),
    (702, 'baraka', 'select stay_or_leave({t04}, ''2026-12-31'')', 'done'),
    (703, 'baraka', 'select stay_or_leave({t04}, ''2027-01-31'')', 'later'),
    (704, 'owner', 'update units set on_public_list = true where id = {u32}', ''),
    (705, 'admin', 'update private.settings set app_day = ''2027-01-05''', ''),
    (706, 'owner', 'select count(*) from units where id = {u32} and on_public_list', '1'),
    (707, 'admin', 'select private.leaving_on({t04})', '2026-12-31'), -- it still counts for "Has Baraka moved out?"
    (708, 'admin', 'insert into payments (tenancy_id, amount, method, reference, paid_on, status, recorded_by) select id, 450000, ''M-Pesa'', ''B1'', private.today(), ''confirmed'', tenant_id from tenancies where id = {t04}', ''),
    (709, 'admin', 'select coalesce(private.leaving_on({t04})::text, ''stays'')', 'stays'),
    (710, 'admin', 'select on_public_list from units where id = {u32}', 'false'), -- off the list at once
    -- 8. Not signed yet, or not moved in yet
    (801, 'owner', 'select accept_application((select id from applications where unit_id = {u40} and status = ''waiting''), {u40})', 'done'),
    (802, 'daudi', 'select stay_or_leave((select id from tenancies where unit_id = {u40} and moved_out_on is null), ''2027-01-31'')', 'gone'),
    (803, 'owner', 'select sign_contract((select c.id from contracts c join tenancies t on t.id = c.tenancy_id where t.unit_id = {u40} and t.moved_out_on is null))', 'done'),
    (804, 'daudi', 'select sign_contract((select c.id from contracts c join tenancies t on t.id = c.tenancy_id where t.unit_id = {u40} and t.moved_out_on is null))', 'done'),
    (805, 'daudi', 'select stay_or_leave((select id from tenancies where unit_id = {u40} and moved_out_on is null), ''2027-01-31'')', 'early'),
    (806, 'admin', 'update private.settings set app_day = ''2027-01-15''', ''),
    (807, 'admin', 'select private.latest_last_day((select id from tenancies where unit_id = {u40} and moved_out_on is null))', '2027-02-14'), -- a rent month from the 15th to the 14th
    (808, 'daudi', 'select stay_or_leave((select id from tenancies where unit_id = {u40} and moved_out_on is null), ''2027-02-15'')', 'later'),
    (809, 'daudi', 'select stay_or_leave((select id from tenancies where unit_id = {u40} and moved_out_on is null), ''2027-02-14'')', 'done'),
    -- 9. The new contract has the new rule 4, and a contract that was signed before keeps its own
    (901, 'admin', 'select count(*) from contracts c join tenancies t on t.id = c.tenancy_id where t.unit_id = {u40} and t.moved_out_on is null and c.terms::text like ''%ana siku 3 za kulipa%''', '1'),
    -- 10. Belmont's case A: Asha leaves on 31 May 2027, and sends 6 more months before, on and after that day. Undone each time with a new answer
    (1001, 'admin', 'update private.settings set app_day = ''2026-12-29''', ''),
    (1002, 'asha', 'select stay_or_leave({t01}, null)', 'done'),
    (1003, 'asha', 'select stay_or_leave({t01}, ''2027-05-31'')', 'done'),
    (1004, 'owner', 'update units set on_public_list = true where id = {u10}', ''),
    (1005, 'admin', 'update private.settings set app_day = ''2027-05-25''', ''),
    (1006, 'asha', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t01}, 3600000, ''M-Pesa'', ''A1'', ''2027-05-25'')', ''), -- before the last day
    (1007, 'admin', 'select coalesce(private.leaving_on({t01})::text, ''stays'')', '2027-05-31'), -- it waits, so nothing changes yet
    (1008, 'admin', 'update private.settings set app_day = ''2027-05-31''', ''),
    (1009, 'owner', 'select mark_moved_out({t01}, ''2027-05-31'', ''x'')', 'waiting'),
    (1010, 'owner', 'update payments set status = ''not received'', reason = ''x'' where reference = ''A1''', ''),
    (1011, 'admin', 'select coalesce(private.leaving_on({t01})::text, ''stays'')', '2027-05-31'), -- after Not received the old last day still counts
    (1012, 'asha', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t01}, 3600000, ''M-Pesa'', ''A2'', ''2027-05-20'')', ''), -- on the last day, and with a date paid from before
    (1013, 'owner', 'update payments set status = ''confirmed'' where reference = ''A2''', ''),
    (1014, 'admin', 'select coalesce(private.leaving_on({t01})::text, ''stays'')', 'stays'),
    (1015, 'admin', 'select on_public_list::text || coalesce(free_from::text, '' no day'') from units where id = {u10}', 'false no day'),
    (1016, 'admin', 'update private.settings set app_day = ''2027-06-10''', ''),
    (1017, 'admin', 'select private.paid_until({t01})', '2027-11-30'),
    (1018, 'owner', 'select mark_moved_out({t01}, ''2027-05-31'', ''x'')', 'staying'), -- what Belmont tried
    (1019, 'owner', 'select mark_moved_out({t01}, ''2027-06-10'', ''x'')', 'staying'),
    (1020, 'server', 'update tenancies set moved_out_on = ''2027-05-31'', move_out_reason = ''x'' where id = {t01}', 'can stay longer'),
    (1021, 'asha', 'select stay_or_leave({t01}, ''2027-11-30'')', 'done'), -- and they can leave again
    (1022, 'admin', 'update private.settings set app_day = ''2027-12-05''', ''),
    (1023, 'asha', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t01}, 3600000, ''M-Pesa'', ''A3'', ''2026-12-29'')', ''), -- after the last day, with a very old date paid
    (1024, 'owner', 'update payments set status = ''confirmed'' where reference = ''A3''', ''),
    (1025, 'admin', 'select coalesce(private.leaving_on({t01})::text, ''stays'')', 'stays'),
    (1026, 'admin', 'insert into payments (tenancy_id, amount, method, paid_on, status, reason, corrects, recorded_by) select tenancy_id, 0, method, paid_on, ''confirmed'', ''x'', id, recorded_by from payments where reference = ''A3''', ''),
    (1027, 'admin', 'select coalesce(private.leaving_on({t01})::text, ''stays'')', '2027-11-30'), -- corrected to 0: the money never came, so the last day counts again
    -- 11. Belmont's case B: Rehema's 450,000 already waits, and they choose 31 December
    (1028, 'admin', 'update private.settings set app_day = ''2026-12-29''', ''),
    (1029, 'rehema', 'select stay_or_leave({t05}, ''2026-12-31'')', 'done'),
    (1030, 'rehema', 'select stay_or_leave({t05}, ''2026-12-31'')', 'done'), -- the second tap
    (1031, 'admin', 'select count(*) from stay_answers where tenancy_id = {t05}', '1'),
    (1032, 'owner', 'select mark_moved_out({t05}, ''2026-12-29'', ''x'')', 'waiting'),
    (1033, 'owner', 'update payments set status = ''confirmed'' where tenancy_id = {t05} and status = ''waiting''', ''),
    (1034, 'admin', 'select private.leaving_on({t05}) || '' '' || private.paid_until({t05})', '2026-12-31 2027-03-31'), -- still leaving: they read before that this money is not refunded
    (1035, 'rehema', 'select stay_or_leave({t05}, ''2027-03-31'')', 'done'), -- and the day can still move to the end of the paid time
    (1036, 'rehema', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t05}, 450000, ''M-Pesa'', ''R1'', ''2026-12-29'')', ''), -- after this answer
    (1037, 'rehema', 'select stay_or_leave({t05}, ''2027-03-31'')', 'done'), -- the same day again, now with a payment that waits: a new answer
    (1038, 'admin', 'select count(*) from stay_answers where tenancy_id = {t05}', '3'),
    (1039, 'owner', 'update payments set status = ''confirmed'' where reference = ''R1''', ''),
    (1040, 'admin', 'select coalesce(private.leaving_on({t05})::text, ''stays'')', '2027-03-31'), -- so it was already waiting, and they still leave
    -- 12. Late, and paying only what is owed until the last day. Juma is paid until 31 January, 350,000 a month
    (1041, 'admin', 'update private.settings set app_day = ''2027-02-21''', ''),
    (1042, 'admin', 'select count(*) from move_outs where tenancy_id = {t02}', '1'),
    (1043, 'juma', 'select stay_or_leave({t02}, ''2027-02-28'')', 'done'),
    (1044, 'juma', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t02}, 350000, ''M-Pesa'', ''J1'', ''2027-02-21'')', ''),
    (1045, 'owner', 'update payments set status = ''confirmed'' where reference = ''J1''', ''),
    (1046, 'admin', 'select coalesce(private.leaving_on({t02})::text, ''stays'')', '2027-02-28'),
    (1047, 'juma', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t02}, 350000, ''M-Pesa'', ''J2'', ''2027-02-21'')', ''), -- a second month is still a part
    (1048, 'owner', 'update payments set status = ''confirmed'' where reference = ''J2''', ''),
    (1049, 'admin', 'select coalesce(private.leaving_on({t02})::text, ''stays'')', '2027-02-28'),
    (1050, 'juma', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t02}, 350000, ''M-Pesa'', ''J3'', ''2027-02-21'')', ''), -- and now the whole period is paid
    (1051, 'owner', 'update payments set status = ''confirmed'' where reference = ''J3''', ''),
    (1052, 'admin', 'select coalesce(private.leaving_on({t02})::text, ''stays'')', 'stays'),
    (1053, 'admin', 'update private.settings set app_day = ''2027-07-20''', ''),
    (1054, 'juma', 'select stay_or_leave({t02}, ''2027-07-31'')', 'done'),
    (1055, 'juma', 'select stay_or_leave({t02}, ''2027-07-25'')', 'done'),
    (1056, 'juma', 'insert into payments (tenancy_id, amount, method, reference, paid_on) values ({t02}, 1050000, ''M-Pesa'', ''J4'', ''2027-07-20'')', ''), -- all 3 months are owed until the last day, also when it is earlier in the last month
    (1057, 'owner', 'update payments set status = ''confirmed'' where reference = ''J4''', ''),
    (1058, 'admin', 'select coalesce(private.leaving_on({t02})::text, ''stays'')', '2027-07-25')
  ) as t (nr, who, sql, wanted) order by nr loop
    total := total + 1;
    q := c.sql;
    q := regexp_replace(q, '\{(ta|tb|tc|tz|ia|ib)\}', 'rpad(''\1'', 43, ''Xy-_9'')', 'g');
    q := regexp_replace(q, '\{t(\d\d)\}', '''c0000000-0000-4000-8000-0000000000\1''', 'g');
    q := regexp_replace(q, '\{u(\d\d)\}', '''b0000000-0000-4000-8000-0000000000\1''', 'g');
    q := regexp_replace(q, '\{new(\d)\}', '''91000000-0000-4000-8000-00000000000\1''::uuid', 'g');
    select u.id into id from auth.users u where email = c.who || '@example.com';
    begin
      perform set_config('request.jwt.claims', case when id is null then '{}' else json_build_object('sub', id, 'role', 'authenticated')::text end, true);
      perform set_config('role', case c.who when 'admin' then 'none' when 'server' then 'service_role' when 'visitor' then 'anon' else 'authenticated' end, true);
      if q !~* '^select' then execute q; got := ''; else execute q into got; got := coalesce(got, 'nothing'); end if;
    exception when others then got := sqlerrm;
    end;
    perform set_config('role', 'none', true);
    if not (got = c.wanted or (got ~ '^[tf]$' and left(c.wanted, 1) = got and c.wanted in ('true', 'false')) or (length(c.wanted) >= 6 and position(c.wanted in got) > 0)) then
      failed := failed || format(E'\n%s %s: wanted "%s", got "%s"', c.nr, c.who, c.wanted, got);
    end if;
  end loop;
  raise exception 'REPORT: % checks, % failed%', total, (length(failed) - length(replace(failed, E'\n', ''))), failed;
end $test$;
