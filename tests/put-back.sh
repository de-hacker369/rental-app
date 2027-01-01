#!/bin/bash
# Tries supabase/put-sample-data-back.sql on the practice copy only: npm run test:put-back
# It makes a mess like a tester would, puts a made-up home in the place of Belmont's own, and checks what is left.
set -uo pipefail
cd "$(dirname "$0")/.."
db=postgresql://postgres:postgres@127.0.0.1:24322/postgres
run() { psql $db -Xq -v ON_ERROR_STOP=1 "$@"; }
failed=0
check() { if [ "$2" = "$3" ]; then echo "PASS $1"; else echo "FAIL $1"; diff <(echo "$2") <(echo "$3") | head -12; failed=1; fi; }
# Accounts made by applying. 1 to 3 go away. 4 to 6 are linked to the own home, and 7 was not made by applying.
person() { echo "'93000000-0000-4000-8000-00000000000$1'"; }
going="$(person 1), $(person 2), $(person 3)" staying="$(person 4), $(person 5), $(person 6), $(person 7)"
own=f0000000-0000-4000-8000-000000000001 added=f0000000-0000-4000-8000-000000000002

# All sample data in words, without random ids, link hashes and the moment it was made.
sample() { run -At <<'SQL'
create temporary view home as select * from public.properties where id::text like 'a0000000-0000-4000-8000-%' and id <> 'a0000000-0000-4000-8000-000000000005';
create temporary view room as select u.* from public.units u join home h on h.id = u.property_id;
create temporary view stay as select t.* from public.tenancies t join room r on r.id = t.unit_id;
select 'person', a.email, p.name, p.role, n.phone from auth.users a join public.profiles p using (id) left join public.phone_numbers n on n.person_id = p.id where p.name <> 'Second Owner' and a.email not like 'new%' order by 2;
select 'home', to_jsonb(h) - 'created_at', l.google_maps_link from home h join public.property_locations l on l.property_id = h.id order by h.id;
select 'unit', to_jsonb(r) - 'created_at' from room r order by id;
select 'photo', to_jsonb(p) - 'id' from public.photos p join home h on h.id = p.property_id order by path;
select 'stay', to_jsonb(s) - 'created_at' from stay s order by id;
select 'payment', to_jsonb(p) - 'id' - 'created_at' - 'answered_at', case when p.status = 'waiting' then p.id::text else p.created_at || ' ' || p.answered_at end from public.payments p join stay s on s.id = p.tenancy_id order by p.reference;
select 'moved out', to_jsonb(m) from public.move_outs m join stay s on s.id = m.tenancy_id;
select 'stay answer', to_jsonb(a) - 'id' - 'answered_at' from public.stay_answers a join stay s on s.id = a.tenancy_id order by a.number;
select 'day', app_day from private.settings;
select 'contract', c.terms, g.signer_id, g.signed_at from public.contracts c join stay s on s.id = c.tenancy_id join public.signatures g on g.contract_id = c.id order by s.id, c.version, g.signer_id;
select 'visit', to_jsonb(v) - 'created_at' - 'link_hash' - 'answered_at' from public.viewings v join room r on r.id = v.unit_id order by v.id;
select 'application', to_jsonb(a) - 'id' - 'created_at' from public.applications a join room r on r.id = a.unit_id;
select 'cost', to_jsonb(c) - 'id' - 'created_at' from public.costs c join home h on h.id = c.property_id order by spent_on, note;
SQL
}
# Everything that must stay the same: log ins, the made-up own home and the second owner's home.
others() { run -At <<SQL
select id, email, encrypted_password, email_confirmed_at from auth.users where id not in ($going) order by id;
select i.id, i.user_id, i.identity_data from auth.identities i where user_id not in ($going) order by i.id;
select * from public.profiles where id in ($staying) order by id;
select * from public.properties where id in ('$own', 'a0000000-0000-4000-8000-000000000005') order by id;
select * from public.property_locations where property_id in ('$own', 'a0000000-0000-4000-8000-000000000005') order by 1;
select * from public.units where property_id in ('$own', 'a0000000-0000-4000-8000-000000000005') order by id;
select * from public.photos where property_id in ('$own', 'a0000000-0000-4000-8000-000000000005') order by id;
select * from public.costs where property_id in ('$own', 'a0000000-0000-4000-8000-000000000005') order by id;
select v.* from public.viewings v join public.units u on u.id = v.unit_id where property_id = '$own' order by id;
select a.* from public.applications a join public.units u on u.id = a.unit_id where property_id = '$own' order by id;
select t.* from public.tenancies t join public.units u on u.id = t.unit_id where property_id = '$own' order by id;
select m.* from public.move_outs m join public.tenancies t on t.id = m.tenancy_id join public.units u on u.id = t.unit_id where property_id = '$own' order by id;
select a.* from public.stay_answers a join public.tenancies t on t.id = a.tenancy_id join public.units u on u.id = t.unit_id where property_id = '$own' order by a.number;
select i.* from public.invites i join public.units u on u.id = i.unit_id where property_id = '$own' order by id;
select c.*, s.* from public.contracts c join public.tenancies t on t.id = c.tenancy_id join public.units u on u.id = t.unit_id left join public.signatures s on s.contract_id = c.id where property_id = '$own' order by c.id;
SQL
}
everything() { sample; others; run -At -c "select id, name from public.properties order by id" -c "select id, status from public.payments order by id"; }
mess() { run <<SQL >/dev/null
create temporary view owner as select id from auth.users where email = 'owner@example.com';
-- Someone else's own home, added before the testers started: 9 rooms, a cost, a photo and a visit.
insert into properties (id, owner_id, name, type, area, created_at) select '$own', id, 'Made-up own home', 'rooms', 'Somewhere', '2026-12-30 19:00+00' from owner on conflict do nothing;
insert into property_locations values ('$own', 'https://www.google.com/maps?q=1,1') on conflict do nothing;
insert into units (property_id, name, monthly_rent, months_per_payment, on_public_list) select '$own', 'Room ' || n, 111000, 3, true from generate_series(1, 9) n on conflict do nothing;
insert into photos (property_id, path) select '$own', '$own/' || gen_random_uuid() || '.jpg' where not exists (select from photos where property_id = '$own');
insert into costs (property_id, type, amount, spent_on) select '$own', 'repairs', 5000, '2026-12-01' where not exists (select from costs where property_id = '$own');
insert into viewings (unit_id, visitor_name, visitor_phone, visit_on, visit_at, link_hash) select id, 'Visitor', '0700 000 099', '2027-01-20', '10:00', encode(extensions.gen_random_bytes(32), 'hex') from units where property_id = '$own' and name = 'Room 1' and not exists (select from viewings where visitor_name = 'Visitor');
-- What a tester can do: a new home with a room and a cost, answers, a correction, a changed home, a new room, deleted costs and visits.
insert into properties (id, owner_id, name, type, area, created_at) select '$added', id, 'Tester home', 'rooms', 'Somewhere', '2026-12-31 09:00+00' from owner;
insert into units (id, property_id, name, monthly_rent, months_per_payment) values ('f1000000-0000-4000-8000-000000000001', '$added', 'Room 1', 100000, 3);
insert into properties (owner_id, name, type, area, created_at) select id, 'Tester home of Joseph', 'house', 'Somewhere', '2026-12-31 09:00+00' from auth.users where email = 'joseph@example.com';
insert into costs (property_id, unit_id, type, amount, spent_on) values ('$added', 'f1000000-0000-4000-8000-000000000001', 'other', 7000, '2026-12-02');
insert into tenancies (unit_id, tenant_id, start_on, end_on, monthly_rent, months_per_payment) select 'f1000000-0000-4000-8000-000000000001', id, '2026-12-01', '2027-11-30', 100000, 3 from auth.users where email = 'daudi@example.com';
update payments set status = 'confirmed' where status = 'waiting';
insert into payments (tenancy_id, amount, method, reference, paid_on, recorded_by) select 'c0000000-0000-4000-8000-000000000004', 450000, 'M-Pesa', 'TESTER-1', '2026-12-29', id from auth.users where email = 'baraka@example.com';
insert into payments (tenancy_id, amount, method, paid_on, status, corrects, reason, recorded_by) select tenancy_id, 1, 'Cash', paid_on, 'confirmed', id, 'Test', recorded_by from payments where reference = 'SAMPLE-1107';
insert into payments (tenancy_id, amount, method, paid_on, status, corrects, reason, recorded_by) select tenancy_id, 2, 'Cash', paid_on, 'confirmed', id, 'Test again', recorded_by from payments where reason = 'Test';
update properties set name = 'Changed by a tester', area = 'Elsewhere', near = '{school}' where name = 'Tegeta House';
update units set monthly_rent = 1, on_public_list = false where id = 'b0000000-0000-4000-8000-000000000040';
insert into units (property_id, name, monthly_rent, months_per_payment) values ('a0000000-0000-4000-8000-000000000003', 'Room 4', 1, 3);
delete from photos where property_id = 'a0000000-0000-4000-8000-000000000004';
delete from costs where property_id = 'a0000000-0000-4000-8000-000000000001';
insert into costs (property_id, type, amount, spent_on) values ('a0000000-0000-4000-8000-000000000001', 'tax', 9, '2026-12-03');
update units set monthly_rent = 5, on_public_list = false where id = 'b0000000-0000-4000-8000-000000000083';
insert into payments (tenancy_id, amount, method, reference, paid_on, recorded_by) select 'c0000000-0000-4000-8000-000000000012', 300000, 'M-Pesa', 'TESTER-2', '2026-12-29', id from auth.users where email = 'salma@example.com';
-- Baraka was marked as moved out twice, once undone. One on the own home comes later, and must stay.
insert into move_outs (tenancy_id, moved_out_on, reason, undone_at) values ('c0000000-0000-4000-8000-000000000004', '2026-12-28', 'Tester', private.app_time() + interval '1 minute'), ('c0000000-0000-4000-8000-000000000004', '2026-12-29', 'Tester', null);
-- Asha said twice that they leave, and the day of the app is later. An answer on the own home comes later, and must stay.
insert into stay_answers (tenancy_id, last_on, paid_until) values ('c0000000-0000-4000-8000-000000000001', '2027-03-31', '2027-05-31'), ('c0000000-0000-4000-8000-000000000001', '2027-02-28', '2027-05-31');
update private.settings set app_day = '2027-02-02';
update profiles set name = 'Other name' where id = (select id from auth.users where email = 'joseph@example.com');
update viewings set status = 'declined' where visitor_name = 'Grace (sample)';
update applications set status = 'declined';
-- People who applied: for a sample home (1 waiting, 2 accepted with a payment, 3 stopped halfway), for a sample home and the own home (4 applied, 5 lives there),
-- for the own home (6), and an account that has nothing to do with applying (7).
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, created_at) select ('93000000-0000-4000-8000-00000000000' || n)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'new' || n || '@example.com', 'secret', '2026-12-31 10:00+00' from generate_series(1, 7) n;
insert into auth.identities (id, provider_id, user_id, provider, identity_data) select gen_random_uuid(), id::text, id, 'email', '{}' from auth.users where email like 'new%';
insert into private.account_places (source_id, account_id, property_id) select gen_random_uuid(), ('93000000-0000-4000-8000-00000000000' || n)::uuid, case n when 6 then '$own' else 'a0000000-0000-4000-8000-000000000006' end::uuid from generate_series(1, 6) n;
insert into invites (id, unit_id, token_hash) select ('94000000-0000-4000-8000-0000000000' || n)::uuid, case when n < 20 then 'b0000000-0000-4000-8000-000000000060' else (select id from units where property_id = '$own' and name = 'Room 2') end::uuid, encode(extensions.gen_random_bytes(32), 'hex') from unnest(array[11, 12, 14, 15, 24, 25, 26]) n;
insert into applications (id, unit_id, applicant_id, invite_id, move_in_on, people) select ('95000000' || substr(id::text, 9))::uuid, unit_id, ('93000000-0000-4000-8000-00000000000' || right(id::text, 1))::uuid, id, '2027-01-10', 1 from invites where id::text like '94000000%';
insert into tenancies (unit_id, tenant_id, start_on, end_on, monthly_rent, months_per_payment, application_id) values ('b0000000-0000-4000-8000-000000000060', $(person 2), '2027-01-10', '2028-01-09', 450000, 6, '95000000-0000-4000-8000-000000000012');
insert into tenancies (unit_id, tenant_id, start_on, end_on, monthly_rent, months_per_payment, application_id) select unit_id, $(person 5), '2027-01-10', '2028-01-09', 111000, 3, id from applications where id = '95000000-0000-4000-8000-000000000025';
insert into payments (tenancy_id, amount, method, paid_on, recorded_by) select id, 5, 'Cash', '2026-12-29', tenant_id from tenancies where tenant_id = $(person 2);
-- 2 has two versions of the contract, the last one signed by both. 5 has one on the own home, signed by the owner.
select private.write_contract(id) from tenancies where tenant_id in ($(person 2), $(person 5));
insert into move_outs (tenancy_id, moved_out_on, reason, undone_at) select id, '2027-01-10', 'Own home', private.app_time() + interval '1 minute' from tenancies where tenant_id = $(person 5);
insert into stay_answers (tenancy_id, last_on, after_move_out) select tenancy_id, '2027-01-31', number from move_outs where reason = 'Own home';
insert into signatures (contract_id, signer_id) select c.id, p.owner_id from contracts c join tenancies t on t.id = c.tenancy_id join units u on u.id = t.unit_id join properties p on p.id = u.property_id where t.tenant_id in ($(person 2), $(person 5));
update tenancies set monthly_rent = 440000, contract_version = 2 where tenant_id = $(person 2);
select private.write_contract(id) from tenancies where tenant_id = $(person 2);
insert into signatures (contract_id, signer_id) select c.id, x.id from contracts c join tenancies t on t.id = c.tenancy_id join units u on u.id = t.unit_id join properties p on p.id = u.property_id, lateral (values (p.owner_id), (t.tenant_id)) x (id) where t.tenant_id = $(person 2) and c.version = 2;
update profiles set name = 'New name' where id = (select id from auth.users where email = 'rehema@example.com');
update phone_numbers set phone = '0700 000 098' where person_id = (select id from auth.users where email = 'juma@example.com');
SQL
}
clean() { run -c "alter table stay_answers disable trigger never_delete; delete from stay_answers; alter table stay_answers enable trigger never_delete"; run -c "alter table move_outs disable trigger never_delete; delete from move_outs; alter table move_outs enable trigger never_delete"; run -c "alter table contracts disable trigger never_delete; alter table signatures disable trigger never_delete;
  delete from signatures where contract_id in (select c.id from contracts c join tenancies t on t.id = c.tenancy_id where tenant_id in ($going, $staying)); delete from contracts where tenancy_id in (select id from tenancies where tenant_id in ($going, $staying));
  alter table contracts enable trigger never_delete; alter table signatures enable trigger never_delete"; run -c "alter table payments disable trigger never_delete; alter table tenancies disable trigger never_delete;
  delete from payments where recorded_by in ($going, $staying); delete from tenancies where tenant_id in ($going, $staying);
  alter table payments enable trigger never_delete; alter table tenancies enable trigger never_delete;
  delete from applications where applicant_id in ($going, $staying); delete from invites where id::text like '94000000%'; delete from auth.users where id in ($going, $staying); delete from private.account_places";
  run -c "update private.settings set app_day = '2026-12-29'" -c "delete from properties where name = 'Tester home of Joseph'"; run -c "alter table payments disable trigger never_delete; alter table tenancies disable trigger never_delete;
  delete from payments where tenancy_id in (select t.id from tenancies t join units u on u.id = t.unit_id where u.property_id = '$added'); delete from tenancies where unit_id in (select id from units where property_id = '$added');
  alter table payments enable trigger never_delete; alter table tenancies enable trigger never_delete;
  delete from costs where property_id in ('$own', '$added'); delete from properties where id in ('$own', '$added')"; run -f supabase/seed.sql; }
back() { run "$@" -f supabase/put-sample-data-back.sql; }

clean
# The lock on the 7 shared log ins is on, as on the real project. The command must work with it, and leave it on.
seven="'owner@example.com', 'rehema@example.com', 'baraka@example.com', 'asha@example.com', 'juma@example.com', 'joseph@example.com', 'salma@example.com'"
run -c "insert into private.shared_log_ins select id from auth.users where email in ($seven) on conflict do nothing"
fresh=$(sample)
[ "$(wc -l <<<"$fresh")" -gt 150 ] || { echo "FAIL the sample data was not read"; exit 1; }
mess || exit 1
logins=$(others)
[ "$(sample)" != "$fresh" ] && echo "PASS the mess is a real mess" || { echo "FAIL the mess changed nothing"; failed=1; }
answer=$(back -At 2>&1); echo "     $answer"
check "the sample data is exactly as in seed.sql" "$fresh" "$(sample)"
check "log ins, the own home and the second owner did not change" "$logins" "$(others)"
check "accounts made by applying for a sample home are gone" "0" "$(run -At -c "select count(*) from auth.users where id in ($going)")"
check "the others stay: 15 first ones, the second owner and 4 linked to another home or not made by applying" "16 4" "$(run -At -c "select concat_ws(' ', count(*) filter (where email not like 'new%'), count(*) filter (where id in ($staying))) from auth.users")"
check "it counts 1 visit, 3 applications and 1 tenant on the own home" "3|1|3|1" "$(cut -d'|' -f6-9 <<<"$answer")"
check "the testers' homes are gone, and nothing else" "$(run -At -c "select count(*) from properties")" "9"
check "the 7 shared log ins are still locked" "$(run -At -c "select count(*) from private.shared_log_ins join auth.users on id = person_id where email in ($seven)")" "7"
check "both versions of the contract of the tester are gone, the one on the own home stays" "$(run -At -c "select count(*) filter (where tenant_id = $(person 5)) || ' ' || count(*) filter (where tenant_id = $(person 2)) from contracts c join tenancies t on t.id = c.tenancy_id")" "1 0"
check "the moved out of the tester is gone, the one on the own home stays" "$(run -At -c "select string_agg(reason, ' ') from move_outs")" "Own home"
check "the answers of the testers are gone, the one on the own home stays" "$(run -At -c "select string_agg(last_on::text, ' ') from stay_answers")" "2027-01-31"
check "the day is 29 December 2026 again" "$(run -At -c "select app_day from private.settings")" "2026-12-29"
check "a confirmed payment still cannot be deleted" "$(run -At -c "delete from payments where status = 'confirmed'" 2>&1 | grep -c ERROR)" "1"
back >/dev/null; check "a second time gives the same" "$fresh$logins" "$(sample)$(others)"

# If anything else would change, everything is cancelled.
for harm in "update public.units set free_from = '2027-05-05' where property_id = '$own'" "update auth.users set encrypted_password = 'x' where email = 'rehema@example.com'" "delete from public.costs where property_id = '$own'" "delete from auth.users where id = $(person 7)" "update public.applications set people = 9 where applicant_id = $(person 4)" "delete from auth.users where email = 'daudi@example.com'"; do
  clean; mess
  run -c "create function public.harm() returns trigger language plpgsql security definer as \$\$ begin $harm; return null; end \$\$; create trigger harm after insert on public.viewings for each statement execute function public.harm()"
  before=$(everything); said=$(back 2>&1)
  check "cancelled: ${harm:0:44}" "$(grep -c 'nothing was changed' <<<"$said") $before" "1 $(everything)"
  run -c "drop trigger harm on public.viewings; drop function public.harm()"
done

# The real project has no second owner, and the command does not bring one back.
clean; mess
run -c "begin; delete from costs where property_id = 'a0000000-0000-4000-8000-000000000005'; delete from properties where id = 'a0000000-0000-4000-8000-000000000005'; delete from auth.users where email = 'owner2@example.com'; commit"
logins=$(others); back >/dev/null
check "without a second owner: the sample data" "$fresh" "$(sample)"
check "without a second owner: nobody comes back" "$logins 2" "$(others) $(run -At -c "select count(*) from profiles where role = 'owner'")"
# The other command: a later day, never an earlier one than the sample data, and never when the app uses the real day.
to() { sed "s/date '2027-02-02' as day/date '$1' as day/" supabase/change-the-day.sql | run -At; }
check "change the day, as the file is" "The app now thinks that it is 2 February 2027 2027-02-02" "$(run -At -f supabase/change-the-day.sql) $(run -At -c "select app_day()")"
check "another day" "The app now thinks that it is 1 March 2027" "$(to 2027-03-01)"
check "a day before the sample data changes nothing" "Nothing changed. Choose a day from 29 December 2026 to 31 December 2028. 2027-03-01" "$(to 2026-12-28) $(run -At -c "select app_day()")"
run -c "update private.settings set app_day = null"
check "with the real day it changes nothing" "Nothing changed. The app uses the real day. 0" "$(to 2027-03-01) $(run -At -c "select count(app_day) from private.settings")"
run -c "truncate private.shared_log_ins"
clean
[ $failed = 0 ] && echo "All good" || echo "Something failed"
exit $failed
