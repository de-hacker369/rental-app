-- Visits, applications, invites, accepting and cancelling, step by step, as each person. Fake data on the practice copy only.
-- Like rules.sql, it always ends with an error on purpose: the error is the report, and it undoes everything the test did.
-- A step is: who asks, what they ask, and the answer (or a part of the refusal). Steps build on each other.
do $test$
declare
  c record;
  id uuid;
  unit text;
  q text;
  got text;
  total int := 0;
  failed text := '';
begin
  -- Four people who made an account by applying.
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data) select ('91000000-0000-4000-8000-00000000000' || n)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'new' || n || '@example.com', '{"name": "New"}' from generate_series(1, 4) n;
  insert into public.phone_numbers select ('91000000-0000-4000-8000-00000000000' || n)::uuid, '0711 000 00' || n from generate_series(1, 4) n;

  -- Only for step 4, and undone with everything else: the owner says no, so the same phone can ask again.
  create function private.ask_five_times(connection text) returns bigint language plpgsql as $f$
  declare answer text; saved bigint := 0;
  begin
    for n in 1..5 loop
      answer := public.ask_visit(left(md5(n::text) || md5(n::text), 43), 'b0000000-0000-4000-8000-000000000060', 'Many', '0700 000 030', '2027-01-05', '10:00', connection);
      if answer = 'saved' then saved := saved + 1; end if;
      update public.viewings set status = 'declined' where visitor_name = 'Many' and status = 'waiting';
    end loop;
    return saved;
  end $f$;

  for c in select * from (values
    -- 1. Asking to visit goes only through the server, with every check
    (101, 'visitor', 'select ask_visit({ta}, {u40}, ''Grace'', ''0700 000 026'', ''2027-01-05'', ''10:00'', ''c'')', 'permission denied'),
    (102, 'rehema', 'select ask_visit({ta}, {u40}, ''Grace'', ''0700 000 026'', ''2027-01-05'', ''10:00'', ''c'')', 'permission denied'),
    (103, 'server', 'select ask_visit(''short'', {u40}, ''Grace'', ''0700 000 026'', ''2027-01-05'', ''10:00'', ''c'')', 'form'),
    (104, 'server', 'select ask_visit({ta}, {u40}, ''Grace'', ''0700 000 026'', ''2027-01-05'', ''11:00'', ''c'')', 'form'),
    (105, 'server', 'select ask_visit({ta}, {u40}, '' '', ''0700 000 026'', ''2027-01-05'', ''10:00'', ''c'')', 'form'),
    (106, 'server', 'select ask_visit({ta}, {u40}, ''Grace'', ''0700 000 026'', ''2026-12-29'', ''10:00'', ''c'')', 'day'),
    (107, 'server', 'select ask_visit({ta}, {u40}, ''Grace'', ''0700 000 026'', ''2027-01-29'', ''10:00'', ''c'')', 'day'),
    (108, 'server', 'select ask_visit({ta}, {u10}, ''Grace'', ''0700 000 026'', ''2027-01-05'', ''10:00'', ''c'')', 'gone'),
    (109, 'server', 'select ask_visit({ta}, {u40}, ''Tester'', ''+255 700 000 026'', ''2026-12-30'', ''10:00'', ''c'')', 'saved'),
    (110, 'server', 'select ask_visit({ta}, {u40}, ''Tester'', ''+255 700 000 026'', ''2026-12-30'', ''10:00'', ''c'')', 'saved'),
    (111, 'server', 'select ask_visit({ta}, {u40}, ''Tester'', ''+255 700 000 026'', ''2027-01-06'', ''10:00'', ''c'')', 'first'),
    (112, 'admin', 'select count(*) from viewings where visitor_name = ''Tester''', '1'),
    (113, 'server', 'select ask_visit({tb}, {u40}, ''Tester'', ''0700000026'', ''2027-01-06'', ''10:00'', ''c'')', 'asked'),
    -- 2. The private link gives one request, and the map and phone only after a yes
    (201, 'visitor', 'select read_visit({ta}) ->> ''state''', 'waiting'),
    (202, 'visitor', 'select coalesce(read_visit({ta}) ->> ''contacts'', ''none'')', 'none'),
    (203, 'visitor', 'select count(*) from regexp_matches(read_visit({ta})::text, ''google|0700 000 001|owner'', ''g'')', '0'),
    (204, 'visitor', 'select read_visit({tb}) ->> ''state''', 'unknown'),
    (205, 'visitor', 'select read_visit(link_hash) from viewings', 'permission denied'),
    (206, 'owner', 'select link_hash from viewings', 'permission denied'),
    (207, 'owner', 'update viewings set status = ''accepted''', 'permission denied'),
    (208, 'joseph', 'select answer_visit({va}, true)', 'gone'),
    (209, 'rehema', 'select answer_visit({va}, true)', 'gone'),
    (210, 'visitor', 'select answer_visit({va}, true)', 'permission denied'),
    (211, 'owner', 'select answer_visit({va}, true)', 'done'),
    (212, 'owner', 'select answer_visit({va}, true)', 'done'),
    (213, 'owner', 'select answer_visit({va}, false)', 'answered'),
    (214, 'visitor', 'select read_visit({ta}) -> ''contacts'' ->> ''phone''', '0700 000 001'),
    (215, 'visitor', 'select count(*) from regexp_matches(read_visit({ta}) -> ''contacts'' ->> ''map'', ''google'')', '1'),
    -- 30 days after the visit day, 30 December, they are gone
    (216, 'admin', 'update private.settings set app_day = ''2027-01-28''', ''),
    (217, 'visitor', 'select read_visit({ta}) -> ''contacts'' ->> ''phone''', '0700 000 001'),
    (218, 'admin', 'update private.settings set app_day = ''2027-01-29''', ''),
    (219, 'visitor', 'select concat(read_visit({ta}) ->> ''state'', coalesce(read_visit({ta}) ->> ''contacts'', '' without''))', 'accepted without'),
    (220, 'admin', 'update private.settings set app_day = ''2026-12-29''', ''),
    -- 3. After a no, the same link asks again
    (301, 'server', 'select ask_visit({tb}, {u60}, ''Second'', ''0700 000 027'', ''2027-01-05'', ''10:00'', ''c'')', 'saved'),
    (302, 'server', 'select ask_visit({tb}, null, null, null, ''2027-01-06'', ''10:00'', ''c'')', 'first'),
    (303, 'owner', 'select answer_visit({vb}, false)', 'done'),
    (304, 'visitor', 'select read_visit({tb}) ->> ''state''', 'declined'),
    (305, 'server', 'select ask_visit({tb}, null, null, null, ''2027-01-06'', ''14:00'', ''c'')', 'saved'),
    (306, 'server', 'select ask_visit({tb}, null, null, null, ''2027-01-06'', ''14:00'', ''c'')', 'saved'),
    (307, 'visitor', 'select concat(read_visit({tb}) ->> ''state'', read_visit({tb}) ->> ''time'', read_visit({tb}) ->> ''name'')', 'waiting14:00Second'),
    (308, 'admin', 'select string_agg(status, '','' order by status) from viewings where visitor_name = ''Second''', 'declined,waiting'),
    (309, 'owner', 'select answer_visit({vb}, true)', 'done'),
    -- 4. Limits: 5 a day for a phone, 20 a day for a connection
    (401, 'admin', 'select private.ask_five_times(''d'')', '5'),
    (402, 'server', 'select ask_visit({tc}, {u60}, ''Many'', ''0700 000 030'', ''2027-01-05'', ''10:00'', ''e'')', 'many'),
    (403, 'admin', 'insert into private.visit_tries (phone_hash, connection_hash) select ''x'' || n, ''busy'' from generate_series(1, 20) n', ''),
    (404, 'server', 'select ask_visit({tc}, {u60}, ''Other'', ''0700 000 031'', ''2027-01-05'', ''10:00'', ''busy'')', 'many'),
    -- 5. An account place: only with an accepted visit, always the same one, at most 20 tries
    (501, 'visitor', 'select state from reserve_account(''visit'', {ta})', 'permission denied'),
    (502, 'owner', 'select state from reserve_account(''visit'', {ta})', 'permission denied'),
    (503, 'server', 'select state from reserve_account(''visit'', {tc})', 'gone'),
    (504, 'server', 'select state from reserve_account(''visit'', {ta})', 'ready'),
    (505, 'server', 'select account is not null and account = (select r.account from reserve_account(''visit'', {ta}) r) from reserve_account(''visit'', {ta})', 'true'),
    (506, 'admin', 'select count(state) from generate_series(1, 25) n, lateral reserve_account(''visit'', case when n > 0 then {tb} end) where state = ''many''', '5'),
    -- 6. Applying: as yourself, once for each visit, with the rent you saw
    (601, 'visitor', 'select send_application(''visit'', {ta}, ''2027-01-15'', 2, 500000, 3, null, null)', 'permission denied'),
    (602, 'owner', 'select send_application(''visit'', {ta}, ''2027-01-15'', 2, 500000, 3, null, null)', 'owner'),
    (603, 'new1', 'select send_application(''visit'', {tc}, ''2027-01-15'', 2, 500000, 3, null, null)', 'gone'),
    (604, 'new1', 'select send_application(''visit'', {ta}, ''2026-12-31'', 2, 500000, 3, null, null)', 'day'),
    (605, 'new1', 'select send_application(''visit'', {ta}, ''2027-04-02'', 2, 500000, 3, null, null)', 'day'),
    (606, 'new1', 'select send_application(''visit'', {ta}, ''2027-01-15'', 0, 500000, 3, null, null)', 'form'),
    (607, 'new1', 'select send_application(''visit'', {ta}, ''2027-01-15'', 2, 400000, 3, null, null)', 'price'),
    (608, 'rehema', 'select send_application(''visit'', {ta}, ''2027-01-15'', 2, 500000, 3, null, null)', 'has home'),
    (609, 'new1', 'select send_application(''visit'', {ta}, ''2027-01-15'', 2, 500000, 3, null, null)', 'sent'),
    (610, 'new1', 'select send_application(''visit'', {ta}, ''2027-01-20'', 3, 500000, 3, null, null)', 'sent'),
    (611, 'new2', 'select send_application(''visit'', {ta}, ''2027-01-15'', 2, 500000, 3, null, null)', 'used'),
    (612, 'server', 'select state from reserve_account(''visit'', {ta})', 'used'),
    (613, 'admin', 'select count(*) from applications where unit_id = {u40}', '2'),
    (614, 'new1', 'insert into applications (unit_id, applicant_id, viewing_id, move_in_on, people) select {u40}, {new1}, id, ''2027-01-15'', 1 from viewings', 'permission denied'),
    -- A new price does not change what was agreed
    (615, 'owner', 'update units set monthly_rent = 550000 where id = {u40}', ''),
    (616, 'new1', 'select concat(monthly_rent, '' '', months_per_payment) from applications', '500000 3'),
    (617, 'new1', 'select count(*) from regexp_matches(my_applications()::text, ''google|0700 000 001'')', '0'),
    (618, 'new2', 'select my_applications()::text', '[]'),
    -- 7. Invites: the owner of an empty home makes one, a new one stops the old one
    (701, 'owner', 'select make_invite({u10}, {ia}) is null', 'true'),
    (702, 'owner', 'select make_invite({u82}, {ia}) is null', 'true'),
    (703, 'rehema', 'select make_invite({u60}, {ia}) is null', 'true'),
    (704, 'owner', 'insert into invites (unit_id, token_hash) values ({u60}, repeat(''a'', 64))', 'permission denied'),
    (705, 'owner', 'select make_invite({u60}, {ia}) is not null', 'true'),
    (706, 'visitor', 'select concat(read_invite({ia}) ->> ''state'', read_invite({ia}) ->> ''owner'')', 'okAmina (sample)'),
    (707, 'visitor', 'select count(*) from regexp_matches(read_invite({ia})::text, ''google|0700 000 001'')', '0'),
    (708, 'owner', 'select make_invite({u60}, {ib}) is not null', 'true'),
    (709, 'visitor', 'select read_invite({ia}) ->> ''state''', 'stopped'),
    (710, 'new2', 'select send_application(''invite'', {ia}, ''2027-01-05'', 1, 450000, 6, null, null)', 'gone'),
    (711, 'new2', 'select send_application(''invite'', {ib}, ''2027-01-05'', 1, 450000, 6, null, null)', 'sent'),
    (712, 'visitor', 'select read_invite({ib}) ->> ''state''', 'used'),
    (713, 'new3', 'select send_application(''invite'', {ib}, ''2027-01-05'', 1, 450000, 6, null, null)', 'used'),
    (714, 'owner', 'select make_invite({u60}, {ic}) is not null', 'true'),
    (715, 'admin', 'update invites set expires_at = now() where used_at is null and stopped_at is null', ''),
    (716, 'visitor', 'select read_invite({ic}) ->> ''state''', 'ended'),
    (717, 'new1', 'select send_application(''visit'', {tb}, ''2027-01-05'', 1, 450000, 6, null, null)', 'sent'),
    -- 8. Accepting: only through the function, only the owner, all or nothing
    (801, 'owner', 'update applications set status = ''accepted''', 'permission denied'),
    (802, 'owner', 'insert into tenancies (unit_id, tenant_id, start_on, end_on, monthly_rent, months_per_payment) select {u40}, {new1}, ''2027-01-15'', ''2028-01-14'', 1, 3', 'permission denied'),
    (803, 'joseph', 'select accept_application({a40}, {u40})', 'gone'),
    (804, 'new1', 'select accept_application({a40}, {u40})', 'gone'),
    (805, 'visitor', 'select accept_application({a40}, {u40})', 'permission denied'),
    (806, 'owner', 'select accept_application({a40}, {u60})', 'taken'),
    (807, 'owner', 'select string_agg(name, '','') from rooms_for_application({a40})', 'Whole house'),
    (808, 'joseph', 'select count(*) from rooms_for_application({a40})', '0'),
    (809, 'owner', 'select accept_application({a40}, {u40})', 'done'),
    (810, 'owner', 'select accept_application({a40}, {u40})', 'done'),
    (811, 'admin', 'select concat_ws('' '', start_on, end_on, monthly_rent, months_per_payment, was_listed) from tenancies where unit_id = {u40} and moved_out_on is null', '2027-01-15 2028-01-14 500000 3 t'),
    (812, 'admin', 'select on_public_list from units where id = {u40}', 'false'),
    -- Daudi, who applied for the same home: it went to someone else. Grace still waited for a visit: closed too
    (813, 'admin', 'select concat_ws('' '', status, closed, answered_at is not null) from applications where applicant_id = {daudi}', 'declined taken t'),
    (814, 'daudi', 'select my_applications() -> 0 ->> ''someoneElse''', 'true'),
    (815, 'admin', 'select concat_ws('' '', status, closed) from viewings where visitor_name like ''Grace%''', 'declined taken'),
    -- The same person applied for Goba too: closed, and a second accept says why
    (816, 'admin', 'select concat_ws('' '', status, closed) from applications where unit_id = {u60} and applicant_id = {new1}', 'declined other home'),
    (817, 'owner', 'select accept_application((select id from applications where unit_id = {u60} and applicant_id = {new1}), {u60})', 'has home'),
    (818, 'new1', 'select send_application(''visit'', {tb}, ''2027-01-05'', 1, 450000, 6, null, null)', 'sent'),
    (819, 'visitor', 'select concat(read_visit({ta}) ->> ''state'', '' '', read_visit({ta}) ->> ''applied'', coalesce(read_visit({ta}) ->> ''contacts'', '' none''))', 'accepted accepted none'),
    (820, 'owner', 'select name || '' '' || (select count(*) from phone_numbers n where n.person_id = p.id) from profiles p where id = {daudi}', 'Daudi (sample) 1'),
    (821, 'admin', 'update applications set answered_at = now() - interval ''31 days'' where applicant_id = {daudi}', ''),
    (822, 'owner', 'select name || '' '' || (select count(*) from phone_numbers n where n.person_id = p.id) from profiles p where id = {daudi}', 'Daudi (sample) 0'),
    (823, 'joseph', 'select count(*) from profiles where id = {daudi}', '0'),
    -- 9. Cancelling. The real day is after 30 December, and only the day of the app counts
    (901, 'owner', 'select accept_application({a60}, {u60})', 'done'),
    (902, 'rehema', 'select cancel_move_in({n60})', 'gone'),
    (903, 'joseph', 'select cancel_move_in({n60})', 'gone'),
    (904, 'visitor', 'select cancel_move_in({n60})', 'permission denied'),
    (905, 'owner', 'update tenancies set cancelled_at = now()', 'permission denied'),
    -- Nothing can be paid before both have signed
    (905.1, 'new2', 'insert into payments (tenancy_id, amount, method, paid_on) values ({n60}, 5000, ''Cash'', ''2026-12-29'')', 'Not signed by both'),
    (905.2, 'owner', 'select sign_contract({c60})', 'done'),
    (905.3, 'new2', 'insert into payments (tenancy_id, amount, method, paid_on) values ({n60}, 5000, ''Cash'', ''2026-12-29'')', 'Not signed by both'),
    (905.4, 'new2', 'select sign_contract({c60})', 'done'),
    (906, 'new2', 'insert into payments (tenancy_id, amount, method, paid_on) values ({n60}, 5000, ''Cash'', ''2026-12-29'')', ''),
    (906.1, 'owner', 'select cancel_move_in({n60})', 'late'),
    (906.2, 'new2', 'select cancel_tenancy({n60}, ''x'', true)', 'waiting'),
    (907, 'owner', 'select cancel_tenancy({n60}, ''x'', true)', 'waiting'),
    (908, 'server', 'update tenancies set cancelled_at = now(), moved_out_on = start_on - 1, move_out_reason = ''x'' where id = {n60}', 'without payments'),
    (909, 'owner', 'update payments set status = ''not received'', reason = ''x'' where status = ''waiting'' and tenancy_id = {n60}', ''),
    -- "Not received" is not paid, so both can cancel again
    (910, 'owner', 'select cancel_tenancy({n60}, ''The roof'', true)', 'done'),
    (911, 'owner', 'select cancel_tenancy({n60}, ''The roof'', true)', 'done'),
    (911.1, 'new2', 'select cancel_tenancy({n60}, ''x'', true)', 'already'),
    (911.2, 'new2', 'select concat_ws('' '', my_applications() -> 0 ->> ''cancelledBy'', my_applications() -> 0 ->> ''reason'')', 'owner The roof'),
    (911.3, 'new2', 'select sign_contract({c60})', 'cancelled'),
    (912, 'admin', 'select on_public_list from units where id = {u60}', 'true'),
    (913, 'new2', 'select concat_ws('' '', my_applications() -> 0 ->> ''status'', my_applications() -> 0 ->> ''cancelled'')', 'accepted true'),
    (914, 'new2', 'select count(*) from tenancies where cancelled_at is not null', '1'),
    (915, 'new2', 'insert into payments (tenancy_id, amount, method, paid_on) select id, 5001, ''Cash'', ''2026-12-29'' from tenancies', 'cancelled'),
    (916, 'owner', 'insert into payments (tenancy_id, amount, method, paid_on) select id, 5001, ''Cash'', ''2026-12-29'' from tenancies where cancelled_at is not null', 'cancelled'),
    (917, 'new2', 'select count(*) from property_locations', '0'),
    (918, 'new2', 'select count(*) from phone_numbers', '1'),
    (919, 'server', 'delete from tenancies where cancelled_at is not null', 'never deleted'),
    -- The home can be given again, also for the same days
    (920, 'owner', 'select make_invite({u60}, {id}) is not null', 'true'),
    (921, 'new2', 'select send_application(''invite'', {id}, ''2026-12-30'', 1, 450000, 6, null, null)', 'sent'),
    (922, 'owner', 'select accept_application({a60}, {u60})', 'done'),
    -- The move-in day is 30 December. The real day is later, but the app says 29 December, so cancelling still works
    (923, 'admin', 'select (now() at time zone ''Africa/Dar_es_Salaam'')::date > ''2026-12-30''', 'true'),
    (924, 'admin', 'update private.settings set app_day = ''2026-12-31''', ''),
    (925, 'owner', 'select cancel_move_in({n60})', 'late'),
    (926, 'admin', 'update private.settings set app_day = null', ''),
    (927, 'owner', 'select cancel_move_in({n60})', 'late'),
    (928, 'admin', 'update private.settings set app_day = ''2026-12-30''', ''),
    (929, 'new2', 'insert into payments (tenancy_id, amount, method, paid_on) values ({n60}, 5000, ''Cash'', ''2026-12-31'')', 'future'),
    (930, 'owner', 'select cancel_move_in({n60})', 'done'),
    (931, 'admin', 'update private.settings set app_day = ''2026-12-29''', ''),
    -- A confirmed payment blocks it too
    (932, 'owner', 'select make_invite({u60}, {ie}) is not null', 'true'),
    (933, 'new2', 'select send_application(''invite'', {ie}, ''2027-01-05'', 1, 450000, 6, null, null)', 'sent'),
    (934, 'owner', 'select accept_application({a60}, {u60})', 'done'),
    (934.1, 'owner', 'select sign_contract({c60})', 'done'),
    (934.2, 'new2', 'select sign_contract({c60})', 'done'),
    (935, 'new2', 'insert into payments (tenancy_id, amount, method, paid_on) values ({n60}, 6000, ''Cash'', ''2026-12-29'')', ''),
    (936, 'owner', 'update payments set status = ''confirmed'' where status = ''waiting'' and tenancy_id = {n60}', ''),
    (937, 'owner', 'select cancel_tenancy({n60}, ''x'', true)', 'paid'),
    (937.1, 'new2', 'select cancel_tenancy({n60}, ''x'', true)', 'paid'),
    -- After Tegeta's move-in is cancelled, it did not go to someone else any more
    (938, 'owner', 'select cancel_move_in((select id from tenancies where unit_id = {u40} and moved_out_on is null))', 'done'),
    (939, 'daudi', 'select my_applications() -> 0 ->> ''someoneElse''', 'false'),
    -- The owner says no: not "someone else"
    (940, 'owner', 'select make_invite({u40}, {if}) is not null', 'true'),
    (941, 'new3', 'select send_application(''invite'', {if}, ''2027-01-15'', 1, 550000, 3, null, null)', 'sent'),
    (942, 'joseph', 'select decline_application({a40})', 'gone'),
    (943, 'owner', 'select decline_application({a40})', 'done'),
    (944, 'new3', 'select concat_ws('' '', my_applications() -> 0 ->> ''status'', my_applications() -> 0 ->> ''someoneElse'', my_applications() -> 0 ->> ''otherHome'')', 'declined false false'),
    -- 9b. Contracts: accepting makes version 1, the owner signs first, and a change is a new version
    (950, 'owner', 'select make_invite({u40}, {ig}) is not null', 'true'),
    (951, 'new1', 'select send_application(''invite'', {ig}, ''2027-01-15'', 1, 550000, 3, null, null)', 'sent'),
    (951.1, 'owner', 'select make_invite({u40}, {ih}) is not null', 'true'),
    (951.2, 'new4', 'select send_application(''invite'', {ih}, ''2027-01-15'', 1, 550000, 3, null, null)', 'sent'),
    (952, 'owner', 'select accept_application((select id from applications where applicant_id = {new1} and status = ''waiting''), {u40})', 'done'),
    -- Accepted, not signed: off the public list, and nobody else can be accepted, invited or visit
    (952.1, 'admin', 'select concat_ws('' '', (select on_public_list from units where id = {u40}), signed_at is null, contract_version) from tenancies where id = {n40}', 'f t 1'),
    (952.2, 'owner', 'select accept_application((select id from applications where applicant_id = {new4}), {u40})', 'answered'),
    (952.3, 'owner', 'select make_invite({u40}, {ih}) is null', 'true'),
    (952.4, 'owner', 'update units set on_public_list = true where id = {u40}', 'cannot go on the public list'),
    (952.5, 'server', 'select ask_visit({tc}, {u40}, ''Late'', ''0700 000 061'', ''2027-01-05'', ''10:00'', ''q'')', 'gone'),
    (953, 'owner', 'select concat_ws('' '', version, terms ->> ''owner'', terms ->> ''tenant'', terms ->> ''home'', terms ->> ''start'', terms ->> ''end'', terms ->> ''monthly_rent'', terms ->> ''months_per_payment'', jsonb_array_length(terms -> ''rules'')) from contracts where id = {c40}', '1 Amina (sample) New Tegeta House 2027-01-15 2028-01-14 550000 3 9'),
    -- The tenant reads nothing before the owner signed
    (954, 'new1', 'select count(*) from contracts where tenancy_id = {n40}', '0'),
    (954.1, 'new1', 'select sign_contract({c40})', 'gone'),
    (954.2, 'joseph', 'select sign_contract({c40})', 'gone'),
    (954.3, 'visitor', 'select sign_contract({c40})', 'permission denied'),
    (954.4, 'joseph', 'select count(*) from contracts where tenancy_id = {n40}', '0'),
    -- Nobody writes a contract or a signature directly
    (955, 'owner', 'insert into contracts (tenancy_id, terms) values ({n40}, ''{}'')', 'permission denied'),
    (955.1, 'owner', 'update contracts set terms = ''{}'' where id = {c40}', 'permission denied'),
    (955.2, 'owner', 'insert into signatures (contract_id, signer_id) values ({c40}, auth.uid())', 'permission denied'),
    (955.3, 'server', 'update contracts set terms = ''{}'' where id = {c40}', 'never changed'),
    (955.4, 'server', 'insert into signatures (contract_id, signer_id) values ({c40}, {new4})', 'Only the owner and the tenant sign'),
    (955.5, 'owner', 'update tenancies set signed_at = now() where id = {n40}', 'permission denied'),
    (955.6, 'owner', 'update tenancies set monthly_rent = 1 where id = {n40}', 'permission denied'),
    (955.7, 'server', 'update tenancies set monthly_rent = 1 where id = {n40}', 'Only "Moved out"'),
    (955.8, 'owner', 'update tenancies set moved_out_on = ''2026-12-29'', move_out_reason = ''x'' where id = {n40}', 'Not signed by both'),
    (956, 'owner', 'select sign_contract({c40})', 'done'),
    (956.1, 'owner', 'select sign_contract({c40})', 'done'),
    (956.2, 'admin', 'select concat_ws('' '', count(*), max(signed_at at time zone ''Africa/Dar_es_Salaam'')::date) from signatures where contract_id = {c40}', '1 2026-12-29'),
    (956.3, 'new1', 'select count(*) from contracts where tenancy_id = {n40}', '1'),
    -- A change: only the owner, with a day from today on. Then the old one cannot be signed, and the new one not yet
    (957, 'new1', 'select change_contract({c40}, ''2027-02-01'', 1, 3)', 'gone'),
    (957.1, 'joseph', 'select change_contract({c40}, ''2027-02-01'', 1, 3)', 'gone'),
    (957.2, 'visitor', 'select change_contract({c40}, ''2027-02-01'', 1, 3)', 'permission denied'),
    (957.3, 'owner', 'select change_contract({c40}, ''2026-12-28'', 550000, 3)', 'day'),
    (957.4, 'owner', 'select change_contract({c40}, ''2028-02-01'', 550000, 3)', 'day'),
    (957.5, 'owner', 'select change_contract({c40}, ''2027-02-01'', 0, 3)', 'form'),
    (957.6, 'owner', 'select change_contract({c40}, ''2027-02-01'', 550000, 4)', 'form'),
    (957.7, 'owner', 'select change_contract({c40}, ''2027-01-15'', 550000, 3)', 'same'),
    (958, 'owner', 'select change_contract({c40}, ''2027-02-01'', 500000, 6)', 'done'),
    (958.1, 'owner', 'select change_contract({k40}, ''2027-02-01'', 500000, 6)', 'done'),
    (958.2, 'owner', 'select change_contract({k40}, ''2027-03-01'', 500000, 6)', 'changed'),
    (958.3, 'admin', 'select concat_ws('' '', contract_version, start_on, end_on, monthly_rent, months_per_payment) from tenancies where id = {n40}', '2 2027-02-01 2028-01-31 500000 6'),
    (958.4, 'new1', 'select sign_contract({k40})', 'changed'),
    (958.5, 'owner', 'select sign_contract({k40})', 'changed'),
    (958.6, 'new1', 'select sign_contract({c40})', 'gone'),
    (958.7, 'new1', 'select string_agg(version::text, '','') from contracts where tenancy_id = {n40}', '1'),
    (958.8, 'owner', 'select terms -> ''rules'' -> 0 ->> 0 from contracts where id = {c40}', 'kwa miezi 6 kila mara'),
    (958.9, 'admin', 'select terms ->> ''start'' from contracts where id = {k40}', '2027-01-15'),
    -- The start day has passed: nobody signs, until there is a new version
    (959, 'owner', 'select sign_contract({c40})', 'done'),
    (959.1, 'admin', 'update private.settings set app_day = ''2027-02-02''', ''),
    (959.2, 'new1', 'select sign_contract({c40})', 'late'),
    (959.3, 'owner', 'select change_contract({c40}, ''2027-02-01'', 510000, 6)', 'day'),
    (959.4, 'owner', 'select change_contract({c40}, ''2027-02-02'', 500000, 6)', 'done'),
    (959.5, 'owner', 'select sign_contract({c40})', 'done'),
    -- A new name later never changes the contract
    (960, 'new1', 'update profiles set name = ''Other'' where id = auth.uid()', ''),
    (960.1, 'new1', 'select sign_contract({c40})', 'done'),
    (960.2, 'admin', 'select concat_ws('' '', terms ->> ''tenant'', version) from contracts where id = {c40}', 'New 3'),
    (960.3, 'admin', 'update profiles set name = ''New'' where id = {new1}', ''),
    (960.4, 'admin', 'select concat_ws('' '', signed_at is not null, (signed_at at time zone ''Africa/Dar_es_Salaam'')::date) from tenancies where id = {n40}', 't 2027-02-02'),
    -- Signed by both: no change, and nothing about it can be written again
    (961, 'owner', 'select change_contract({c40}, ''2027-03-01'', 1, 3)', 'signed'),
    (961.1, 'server', 'update tenancies set monthly_rent = 1, contract_version = 4 where id = {n40}', 'Only "Moved out"'),
    (961.2, 'server', 'update tenancies set signed_at = null where id = {n40}', 'set once'),
    -- Cancelling when signed: a reason, and until and on the start day
    (962, 'new1', 'select cancel_tenancy({n40}, '' '', true)', 'form'),
    (962.1, 'new1', 'select cancel_tenancy({n40}, repeat(''x'', 501), true)', 'form'),
    (962.2, 'joseph', 'select cancel_tenancy({n40}, ''x'', true)', 'gone'),
    (962.3, 'new4', 'select cancel_tenancy({n40}, ''x'', true)', 'gone'),
    (962.4, 'visitor', 'select cancel_tenancy({n40}, ''x'', true)', 'permission denied'),
    -- The page still said "not signed", so nobody cancels a signed contract without knowing it
    (962.5, 'owner', 'select cancel_tenancy({n40}, ''x'', false)', 'signed'),
    (963, 'admin', 'update private.settings set app_day = ''2027-02-03''', ''),
    (963.1, 'new1', 'select cancel_tenancy({n40}, ''x'', true)', 'late'),
    (963.2, 'owner', 'select cancel_tenancy({n40}, ''x'', true)', 'late'),
    (963.3, 'admin', 'update private.settings set app_day = ''2027-02-02''', ''),
    (963.4, 'new1', 'select cancel_tenancy({n40}, '' A job in Arusha '', true)', 'done'),
    (963.5, 'admin', 'select concat_ws('' '', cancelled_by, move_out_reason, moved_out_on, (cancelled_at at time zone ''Africa/Dar_es_Salaam'')::date) from tenancies where id = {n40}', 'tenant A job in Arusha 2027-02-01 2027-02-02'),
    (963.6, 'admin', 'select on_public_list from units where id = {u40}', 'true'),
    (963.7, 'owner', 'select cancel_tenancy({n40}, ''x'', true)', 'already'),
    (963.8, 'owner', 'select change_contract({c40}, ''2027-03-01'', 1, 3)', 'cancelled'),
    (963.9, 'new1', 'select count(*) from contracts where tenancy_id = {n40}', '3'),
    (964, 'admin', 'update private.settings set app_day = ''2026-12-29''', ''),
    -- "I do not want this home": before the owner signed, and also after the start day
    (965, 'owner', 'select make_invite({u40}, {ii}) is not null', 'true'),
    (965.1, 'new1', 'select send_application(''invite'', {ii}, ''2027-01-15'', 1, 550000, 3, null, null)', 'sent'),
    (965.2, 'owner', 'select accept_application((select id from applications where applicant_id = {new1} and status = ''waiting''), {u40})', 'done'),
    (965.3, 'admin', 'update private.settings set app_day = ''2027-02-20''', ''),
    (965.4, 'new1', 'select cancel_tenancy({n40}, ''No'', false)', 'done'),
    (965.5, 'admin', 'update private.settings set app_day = ''2026-12-29''', ''),
    (965.6, 'new1', 'select private.has_home({new1})', 'permission denied'),
    (965.7, 'admin', 'select private.has_home({new1})', 'false'),
    -- 10. Rooms: the owner chooses one, and the others keep their chance until the last one is gone
    (1001, 'server', 'select ask_visit({tr1}, {u82}, ''Room one'', ''0700 000 041'', ''2026-12-30'', ''10:00'', ''r'')', 'saved'),
    (1002, 'server', 'select ask_visit({tr2}, {u82}, ''Room two'', ''0700 000 042'', ''2026-12-30'', ''10:00'', ''r'')', 'saved'),
    (1003, 'joseph', 'select string_agg(answer_visit(id, true), '','') from viewings', 'done,done'),
    (1004, 'new3', 'select send_application(''visit'', {tr1}, ''2027-01-04'', 1, 100000, 3, null, null)', 'sent'),
    (1005, 'new4', 'select send_application(''visit'', {tr2}, ''2027-01-04'', 1, 100000, 3, null, null)', 'sent'),
    (1006, 'joseph', 'select string_agg(name, '','') from rooms_for_application((select id from applications where applicant_id = {new3}))', 'Room 2,Room 3,Room 4'),
    (1007, 'joseph', 'select accept_application((select id from applications where applicant_id = {new3}), {u81})', 'taken'),
    (1008, 'joseph', 'update units set free_from = ''2027-02-01'' where id = {u84}', ''),
    (1009, 'joseph', 'select accept_application((select id from applications where applicant_id = {new3}), {u84})', 'day'),
    (1010, 'joseph', 'select accept_application((select id from applications where applicant_id = {new3}), {u82})', 'done'),
    (1011, 'joseph', 'select status from applications where applicant_id = {new4}', 'waiting'),
    (1012, 'visitor', 'select concat(read_visit({tr2}) ->> ''state'', read_visit({tr2}) -> ''contacts'' ->> ''phone'')', 'accepted0700 000 016'),
    (1013, 'admin', 'update units set monthly_rent = 200000 where id = {u84}', ''),
    (1014, 'joseph', 'select accept_application((select id from applications where applicant_id = {new4}), {u84})', 'taken'),
    (1015, 'server', 'insert into tenancies (unit_id, tenant_id, start_on, end_on, monthly_rent, months_per_payment) values ({u83}, {new3}, ''2027-01-04'', ''2028-01-03'', 1, 3)', 'one_home_for_a_person'),
    -- A move-in day that has passed
    (1016, 'admin', 'update private.settings set app_day = ''2027-01-05''', ''),
    (1017, 'joseph', 'select accept_application((select id from applications where applicant_id = {new4}), {u83})', 'late'),
    (1018, 'admin', 'update private.settings set app_day = ''2026-12-29''', ''),
    -- 11. A deleted home leaves only the codes of its links
    (1101, 'admin', 'insert into properties (id, owner_id, name, type, area) select ''92000000-0000-4000-8000-000000000001'', id, ''Short'', ''house'', ''Goba'' from auth.users where email = ''owner@example.com''', ''),
    (1102, 'admin', 'insert into units (id, property_id, name, monthly_rent, months_per_payment, on_public_list) values (''92000000-0000-4000-8000-000000000002'', ''92000000-0000-4000-8000-000000000001'', ''Whole house'', 1000, 3, true)', ''),
    (1103, 'server', 'select ask_visit({tz}, ''92000000-0000-4000-8000-000000000002'', ''Gone'', ''0700 000 051'', ''2026-12-30'', ''10:00'', ''z'')', 'saved'),
    (1104, 'owner', 'select make_invite(''92000000-0000-4000-8000-000000000002'', {iz}) is not null', 'true'),
    (1105, 'owner', 'select delete_property(''92000000-0000-4000-8000-000000000001'')', 'true'),
    (1106, 'visitor', 'select concat_ws('' '', read_visit({tz}) ->> ''state'', read_invite({iz}) ->> ''state'')', 'gone gone'),
    (1107, 'server', 'select ask_visit({tz}, null, null, null, ''2026-12-30'', ''10:00'', ''z'')', 'gone'),
    (1108, 'admin', 'select count(*) from viewings where visitor_name = ''Gone''', '0'),
    -- 12. Nobody reads the private tables, and the second owner sees nothing
    (1201, 'owner', 'select * from private.settings', 'permission denied'),
    (1202, 'visitor', 'select * from private.account_places', 'permission denied'),
    (1203, 'server', 'select * from private.visit_tries', 'permission denied'),
    (1204, 'owner2', 'select count(*) from viewings', '0'),
    (1205, 'owner2', 'select count(*) from applications', '0'),
    (1206, 'owner2', 'select count(*) from invites', '0'),
    (1207, 'owner', 'select token_hash from invites', 'permission denied'),
    (1208, 'visitor', 'select private.home_facts({u40})', 'permission denied'),
    (12081, 'owner2', 'select * from private.shared_log_ins', 'permission denied'),
    (12082, 'rehema', 'delete from private.shared_log_ins', 'permission denied'),
    (12083, 'visitor', 'insert into private.shared_log_ins select gen_random_uuid()', 'permission denied'),
    (12084, 'server', 'delete from private.shared_log_ins', 'permission denied'),
    (12085, 'visitor', 'select my_log_in_is_shared()', 'permission denied'),
    (1209, 'rehema', 'select private.link_source(''visit'', {ta})', 'permission denied'),
    (1210, 'visitor', 'select my_applications()', 'permission denied')
  ) as t (nr, who, sql, wanted) order by nr loop
    total := total + 1;
    q := c.sql;
    -- Every link has its own made-up code of 43 letters.
    q := regexp_replace(q, '\{(ta|tb|tc|tr1|tr2|tz|ia|ib|ic|id|ie|if|ig|ih|ii|iz)\}', 'rpad(''\1'', 43, ''Xy-_9'')', 'g');
    q := regexp_replace(q, '\{u(\d\d)\}', '''b0000000-0000-4000-8000-0000000000\1''', 'g');
    q := regexp_replace(q, '\{new(\d)\}', '''91000000-0000-4000-8000-00000000000\1''::uuid', 'g');
    q := replace(q, '{daudi}', quote_literal((select u.id from auth.users u where email = 'daudi@example.com')) || '::uuid');
    q := replace(q, '{va}', '''' || coalesce((select v.id::text from public.viewings v where link_hash = private.scramble(rpad('ta', 43, 'Xy-_9'))), '') || '''');
    q := replace(q, '{vb}', '''' || coalesce((select v.id::text from public.viewings v where link_hash = private.scramble(rpad('tb', 43, 'Xy-_9'))), '') || '''');
    q := replace(q, '{a40}', '''' || coalesce((select a.id::text from public.applications a join public.profiles p on p.id = a.applicant_id where unit_id = 'b0000000-0000-4000-8000-000000000040' and p.name = 'New' order by a.status = 'waiting' desc, a.created_at desc limit 1), '') || '''');
    q := replace(q, '{a60}', '''' || coalesce((select a.id::text from public.applications a where unit_id = 'b0000000-0000-4000-8000-000000000060' and status = 'waiting' limit 1), '') || '''');
    -- {n40} the newest tenancy of Tegeta, {c40} its newest contract, {k40} the first version
    for unit in select unnest(array['40', '60']) loop
      q := replace(q, '{c' || unit || '}', '''' || coalesce((select k.id::text from public.contracts k join public.tenancies t on t.id = k.tenancy_id where t.unit_id = ('b0000000-0000-4000-8000-0000000000' || unit)::uuid and t.application_id is not null order by t.created_at desc, t.cancelled_at is null desc, t.cancelled_at desc, k.version desc limit 1), '') || '''');
      q := replace(q, '{n' || unit || '}', '''' || coalesce((select t.id::text from public.tenancies t where t.unit_id = ('b0000000-0000-4000-8000-0000000000' || unit)::uuid and t.application_id is not null order by t.cancelled_at is null desc, t.cancelled_at desc limit 1), '') || '''');
    end loop;
    q := replace(q, '{k40}', '''' || coalesce((select k.id::text from public.contracts k join public.tenancies t on t.id = k.tenancy_id where t.unit_id = 'b0000000-0000-4000-8000-000000000040' and t.cancelled_at is null and t.application_id is not null and k.version = 1), '') || '''');
    select u.id into id from auth.users u where email = c.who || '@example.com';
    begin
      perform set_config('request.jwt.claims', case when id is null then '{}' else json_build_object('sub', id, 'role', 'authenticated')::text end, true);
      perform set_config('role', case c.who when 'admin' then 'none' when 'server' then 'service_role' when 'visitor' then 'anon' else 'authenticated' end, true);
      if c.wanted = '' or q !~* '^select' then execute q; got := ''; else execute q into got; end if;
    exception when others then got := sqlerrm;
    end;
    perform set_config('role', 'none', true);
    got := coalesce(got, 'nothing');
    if not (got = c.wanted or (got ~ '^[tf]$' and left(c.wanted, 1) = got and c.wanted in ('true', 'false')) or (length(c.wanted) >= 6 and position(c.wanted in got) > 0)) then
      failed := failed || format(E'\n%s %s: wanted "%s", got "%s"', c.nr, c.who, c.wanted, got);
    end if;
  end loop;
  raise exception 'REPORT: % checks, % failed%', total, (length(failed) - length(replace(failed, E'\n', ''))), failed;
end $test$;
