-- Moved out, undo, old rent and "Still living here", step by step, as each person. Fake data on the practice copy only.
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

  for c in select * from (values
    -- 1. Who can mark it, and which days. Baraka is paid until 30 November
    (101, 'visitor', 'select mark_moved_out({t04}, ''2026-12-28'', ''x'')', 'permission denied'),
    (102, 'baraka', 'select mark_moved_out({t04}, ''2026-12-28'', ''x'')', 'gone'),
    (103, 'owner2', 'select mark_moved_out({t04}, ''2026-12-28'', ''x'')', 'gone'),
    (104, 'joseph', 'select mark_moved_out({t04}, ''2026-12-28'', ''x'')', 'gone'),
    (105, 'owner', 'select mark_moved_out({t04}, ''2026-11-29'', ''x'')', 'day'),
    (106, 'owner', 'select mark_moved_out({t04}, ''2026-12-30'', ''x'')', 'day'),
    (107, 'owner', 'select mark_moved_out({t04}, null, ''x'')', 'form'),
    (108, 'owner', 'select mark_moved_out({t04}, ''2026-12-28'', '' '')', 'form'),
    (109, 'owner', 'select mark_moved_out({t04}, ''2026-12-28'', repeat(''x'', 301))', 'form'),
    (110, 'owner', 'select mark_moved_out({t05}, ''2026-12-29'', ''x'')', 'waiting'),
    (111, 'owner', 'select mark_moved_out({t01}, ''2026-12-29'', ''x'')', 'day'),
    (112, 'server', 'update tenancies set moved_out_on = ''2026-12-29'', move_out_reason = ''x'' where id = {t01}', 'can stay longer'),
    (113, 'owner', 'select mark_moved_out({t06}, ''2026-12-29'', ''x'')', 'already'),
    (114, 'baraka', 'select after_moving_out({t04})', 'nothing'),
    (115, 'owner', 'insert into payments (tenancy_id, amount, method, paid_on) values ({t04}, 5000, ''Cash'', ''2026-12-29'')', 'Old rent is only for'),
    (116, 'owner', 'select mark_moved_out({t04}, ''2026-12-28'', '' Rent was not paid '')', 'done'),
    (117, 'owner', 'select mark_moved_out({t04}, ''2026-12-28'', ''Rent was not paid'')', 'done'),
    (118, 'owner', 'select mark_moved_out({t04}, ''2026-12-27'', ''Rent was not paid'')', 'already'),
    (119, 'admin', 'select count(*) from move_outs where (marked_at at time zone ''Africa/Dar_es_Salaam'')::date = ''2026-12-29'' and reason = ''Rent was not paid''', '1'),
    -- 2. Who reads it, and nobody writes it
    (201, 'baraka', 'select count(*) from move_outs', '1'),
    (202, 'owner', 'select count(*) from move_outs', '1'),
    (203, 'rehema', 'select count(*) from move_outs', '0'),
    (204, 'joseph', 'select count(*) from move_outs', '0'),
    (205, 'visitor', 'select count(*) from move_outs', 'permission denied'),
    (206, 'owner', 'update move_outs set undone_at = now()', 'permission denied'),
    (207, 'owner', 'delete from move_outs', 'permission denied'),
    (208, 'owner', 'insert into move_outs (tenancy_id, moved_out_on, reason) values ({t01}, ''2026-12-29'', ''x'')', 'permission denied'),
    (209, 'server', 'update move_outs set reason = ''y''', 'permission denied'),
    (210, 'admin', 'update move_outs set reason = ''y''', 'only be undone'),
    (211, 'admin', 'delete from move_outs', 'never deleted'),
    (212, 'server', 'update tenancies set moved_out_on = null, move_out_reason = null where id = {t04}', 'has ended'),
    (213, 'owner', 'update tenancies set moved_out_on = null, move_out_reason = null where id = {t04}', 'permission denied'),
    (214, 'owner', 'select undo_moved_out({t06})', 'gone'),
    (215, 'baraka', 'select undo_moved_out({t04})', 'gone'),
    (216, 'joseph', 'select undo_moved_out({t04})', 'gone'),
    -- 3. The phone number while undo is possible or rent is owed. Never the map
    (301, 'baraka', 'select after_moving_out({t04}) ->> ''phone''', '0700 000 001'),
    (302, 'baraka', 'select after_moving_out({t04}) ->> ''undo''', 'yes'),
    (303, 'baraka', 'select count(*) from property_locations', '0'),
    (304, 'baraka', 'select after_moving_out({t04})::text like ''%maps%''', 'false'),
    (305, 'rehema', 'select after_moving_out({t04})', 'nothing'),
    (306, 'joseph', 'select after_moving_out({t04})', 'nothing'),
    (307, 'visitor', 'select after_moving_out({t04})', 'permission denied'),
    (308, 'owner', 'select after_moving_out({t04})::text', '{"undo": "yes"}'),
    (309, 'joyce', 'select concat(after_moving_out({t11}) ->> ''phone'', after_moving_out({t11}) ->> ''undo'')', 'no'),
    -- 4. Old rent, in parts. 150,000 is owed
    (401, 'baraka', 'insert into payments (tenancy_id, amount, method, paid_on) values ({t04}, 5000, ''Cash'', ''2026-12-29'')', 'nothing can be sent'),
    (402, 'owner', 'insert into payments (tenancy_id, amount, method, paid_on) values ({t04}, 150001, ''Cash'', ''2026-12-29'')', 'more than what is still owed'),
    (403, 'owner', 'insert into payments (tenancy_id, amount, method, paid_on) values ({t04}, 0, ''Cash'', ''2026-12-29'')', 'violates check constraint'),
    (404, 'joseph', 'insert into payments (tenancy_id, amount, method, paid_on) values ({t04}, 5000, ''Cash'', ''2026-12-29'')', 'row-level security'),
    (405, 'owner', 'insert into payments (tenancy_id, amount, method, paid_on) values ({t04}, 100000, ''Cash'', ''2026-12-29'')', ''),
    (406, 'owner', 'insert into payments (tenancy_id, amount, method, paid_on) values ({t04}, 50001, ''Cash'', ''2026-12-29'')', 'more than what is still owed'),
    (407, 'owner', 'insert into payments (tenancy_id, amount, method, paid_on) values ({t04}, 50000, ''Cash'', ''2026-12-29'')', ''),
    (408, 'owner', 'insert into payments (tenancy_id, amount, method, paid_on) values ({t04}, 1, ''Cash'', ''2026-12-29'')', 'more than what is still owed'),
    (409, 'admin', 'select private.owed_after_leaving({t04})', '0'),
    (410, 'baraka', 'select count(*) from payments where status = ''confirmed''', '3'),
    -- 5. People ask for the room. Room 2 is the only empty one here
    (501, 'owner', 'update units set on_public_list = true where id = {u32}', ''),
    (502, 'server', 'select ask_visit({ta}, {u32}, ''Later'', ''0700 000 021'', ''2027-01-10'', ''10:00'', ''c1'')', 'saved'),
    (503, 'server', 'select ask_visit({tb}, {u32}, ''Waits'', ''0700 000 022'', ''2027-01-11'', ''10:00'', ''c2'')', 'saved'),
    (504, 'server', 'select ask_visit({tc}, {u32}, ''Applied'', ''0700 000 023'', ''2026-12-30'', ''10:00'', ''c3'')', 'saved'),
    (505, 'owner', 'select answer_visit(id, true) from viewings where visitor_name = ''Later''', 'done'),
    (506, 'owner', 'select answer_visit(id, true) from viewings where visitor_name = ''Applied''', 'done'),
    (507, 'visitor', 'select read_visit({ta}) -> ''contacts'' ->> ''map'' is not null', 'true'),
    (508, 'admin', 'insert into private.account_places (source_id, account_id, property_id) select id, {new1}, ''a0000000-0000-4000-8000-000000000003'' from viewings where visitor_name = ''Applied''', ''),
    (509, 'new1', 'select send_application(''visit'', {tc}, ''2027-01-05'', 1, 150000, 3, null, null)', 'sent'),
    -- 6. Day 7 works, day 8 does not
    (601, 'admin', 'update private.settings set app_day = ''2027-01-06''', ''),
    (602, 'owner', 'select undo_moved_out({t04})', 'late'),
    (603, 'owner', 'select after_moving_out({t04}) ->> ''undo''', 'late'),
    (604, 'baraka', 'select concat(after_moving_out({t04}) ->> ''undo'', after_moving_out({t04}) ->> ''phone'')', 'no'),
    (605, 'admin', 'update private.settings set app_day = ''2027-01-05''', ''),
    (606, 'baraka', 'select concat(after_moving_out({t04}) ->> ''undo'', after_moving_out({t04}) ->> ''phone'')', 'yes0700 000 001'),
    (607, 'owner', 'select undo_moved_out({t04})', 'done'),
    (608, 'owner', 'select undo_moved_out({t04})', 'done'),
    (609, 'baraka', 'select concat(moved_out_on, move_out_reason) from tenancies', ''),
    (610, 'admin', 'select on_public_list from units where id = {u32}', 'false'),
    (611, 'baraka', 'select count(*) from property_locations', '1'),
    (612, 'baraka', 'select count(*) from move_outs where undone_at is not null', '1'),
    (613, 'admin', 'update move_outs set undone_at = null', 'only be undone'),
    (614, 'admin', 'select private.paid_until({t04})', '2026-12-31'),
    -- 7. The kind answer for all three, also for a visit that was accepted for a later day
    (701, 'visitor', 'select read_visit({ta})::text', '{"name": "Later", "place": "Sinza Rooms", "state": "staying"}'),
    (702, 'visitor', 'select read_visit({tb}) ->> ''state''', 'staying'),
    (703, 'visitor', 'select concat(read_visit({tc}) ->> ''applied'', '' '', read_visit({tc}) ->> ''contacts'')', 'declined '),
    (704, 'new1', 'select concat_ws('' '', my_applications() -> 0 ->> ''status'', my_applications() -> 0 ->> ''staying'', my_applications() -> 0 ->> ''someoneElse'')', 'declined true false'),
    (705, 'owner', 'select string_agg(concat_ws('' '', visitor_name, status, closed), '', '' order by visitor_name) from viewings where unit_id = {u32}', 'Applied accepted, Later declined staying, Waits declined staying'),
    (706, 'owner', 'select accept_application((select id from applications where unit_id = {u32}), {u32})', 'answered'),
    (707, 'admin', 'update viewings set status = ''accepted'' where visitor_name = ''Later''', 'already has an answer'),
    -- 8. It can happen again. Paid until 31 December, so a day before that is refused now
    (801, 'owner', 'select mark_moved_out({t04}, ''2026-12-30'', ''Again'')', 'day'),
    (802, 'owner', 'select mark_moved_out({t04}, ''2026-12-31'', ''Again'')', 'done'),
    (803, 'baraka', 'select count(*) from move_outs', '2'),
    -- A new tenant, and then no undo. Also not after that one left again
    (804, 'owner', 'select make_invite({u32}, {ia}) is not null', 'true'),
    (805, 'new2', 'select send_application(''invite'', {ia}, ''2027-01-05'', 1, 150000, 3, null, null)', 'sent'),
    (806, 'owner', 'select accept_application((select id from applications where status = ''waiting'' and unit_id = {u32}), {u32})', 'done'),
    (807, 'owner', 'select undo_moved_out({t04})', 'taken'),
    (808, 'owner', 'select after_moving_out({t04}) ->> ''undo''', 'taken'),
    (809, 'baraka', 'select concat(after_moving_out({t04}) ->> ''undo'', after_moving_out({t04}) ->> ''phone'')', 'no'),
    (810, 'owner', 'select cancel_tenancy((select id from tenancies where unit_id = {u32} and moved_out_on is null), ''x'', false)', 'done'),
    (811, 'owner', 'select after_moving_out({t04}) ->> ''undo''', 'yes'),
    -- The person has another home now
    (812, 'joseph', 'select make_invite({u82}, {ib}) is not null', 'true'),
    (813, 'baraka', 'select send_application(''invite'', {ib}, ''2027-01-05'', 1, 100000, 3, null, null)', 'sent'),
    (814, 'joseph', 'select accept_application((select id from applications where unit_id = {u82}), {u82})', 'done'),
    (815, 'owner', 'select undo_moved_out({t04})', 'has home'),
    (816, 'baraka', 'select after_moving_out({t04}) ->> ''undo''', 'no'),
    (817, 'admin', 'update private.settings set app_day = ''2026-12-29''', ''),
    -- 9. Still living here: only after both have ended
    (901, 'owner', 'select still_living_here({t02})', 'early'),
    (902, 'owner', 'select still_living_here({t01})', 'early'),
    (903, 'owner', 'select still_living_here({t12})', 'gone'),
    (904, 'salma', 'select still_living_here({t12})', 'gone'),
    (905, 'visitor', 'select still_living_here({t12})', 'permission denied'),
    (906, 'joseph', 'select still_living_here({t12})', 'done'),
    (907, 'salma', 'select still_living_on from tenancies', '2026-12-29'),
    (908, 'joseph', 'update tenancies set still_living_on = ''2020-01-01''', 'permission denied'),
    (909, 'joseph', 'select mark_moved_out({t12}, ''2026-12-28'', ''The contract ended'')', 'done'),
    (910, 'admin', 'select private.owed_after_leaving({t12})', '0'),
    (911, 'joseph', 'insert into payments (tenancy_id, amount, method, paid_on) values ({t12}, 1, ''Cash'', ''2026-12-29'')', 'more than what is still owed'),
    (912, 'joseph', 'select undo_moved_out({t12})', 'done'),
    -- 10. The other rooms of the same kind stay open: with a free room left, nobody is sent away
    (1001, 'joseph', 'select mark_moved_out({t12}, ''2026-12-28'', ''The contract ended'')', 'done'),
    (1002, 'joseph', 'update units set on_public_list = true where id = {u81}', ''),
    (1003, 'server', 'select ask_visit({tz}, {u81}, ''Room'', ''0700 000 024'', ''2027-01-10'', ''10:00'', ''c4'')', 'saved'),
    (1004, 'joseph', 'select undo_moved_out({t12})', 'done'),
    (1005, 'visitor', 'select read_visit({tz}) ->> ''state''', 'waiting'),
    -- 11. In the demo the day stands still and the clock moves on: marked late in the evening, undone the next morning, and marked again
    (1101, 'joseph', 'select mark_moved_out({t12}, ''2026-12-28'', ''Evening'')', 'done'),
    (1102, 'admin', 'alter table move_outs disable trigger keep_move_out; update move_outs set marked_at = ''2026-12-29 23:59:59.999+03'' where undone_at is null and tenancy_id = {t12}; alter table move_outs enable trigger keep_move_out', ''),
    (1103, 'joseph', 'select after_moving_out({t12}) ->> ''undo''', 'yes'),
    (1104, 'joseph', 'select undo_moved_out({t12})', 'done'),
    (1105, 'salma', 'select concat(moved_out_on, move_out_reason) from tenancies', ''),
    (1106, 'admin', 'select undone_at = marked_at from move_outs where reason = ''Evening''', 'true'),
    (1107, 'joseph', 'select undo_moved_out({t12})', 'done'),
    (1108, 'joseph', 'select mark_moved_out({t12}, ''2026-12-29'', ''Morning'')', 'done'),
    (1109, 'admin', 'select reason from move_outs where tenancy_id = {t12} order by marked_at desc limit 1', 'Evening'), -- the clock is wrong about what is newest
    (1110, 'salma', 'select concat_ws('' '', reason, undone_at is null) from move_outs order by number desc limit 1', 'Morning t'),
    (1111, 'joseph', 'update move_outs set number = 1', 'permission denied'),
    (1112, 'joseph', 'select undo_moved_out({t12})', 'done'),
    (1113, 'admin', 'select string_agg(concat(reason, undone_at is null), '' '' order by number desc) from move_outs where tenancy_id = {t12} and reason in (''Morning'', ''Evening'')', 'Morningf Eveningf')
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
