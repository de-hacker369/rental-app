#!/bin/bash
# Tries supabase/put-sample-data-back.sql on the practice copy only: npm run test:put-back
# It makes a mess like a tester would, puts a made-up home in the place of Belmont's own, and checks what is left.
set -uo pipefail
cd "$(dirname "$0")/.."
db=postgresql://postgres:postgres@127.0.0.1:24322/postgres
run() { psql $db -Xq -v ON_ERROR_STOP=1 "$@"; }
failed=0
check() { if [ "$2" = "$3" ]; then echo "PASS $1"; else echo "FAIL $1"; diff <(echo "$2") <(echo "$3") | head -12; failed=1; fi; }
own=f0000000-0000-4000-8000-000000000001 added=f0000000-0000-4000-8000-000000000002

# All sample data in words, without random ids, link hashes and the moment it was made.
sample() { run -At <<'SQL'
create temporary view home as select * from public.properties where id::text like 'a0000000-0000-4000-8000-%' and id <> 'a0000000-0000-4000-8000-000000000005';
create temporary view room as select u.* from public.units u join home h on h.id = u.property_id;
create temporary view stay as select t.* from public.tenancies t join room r on r.id = t.unit_id;
select 'person', a.email, p.name, p.role, n.phone from auth.users a join public.profiles p using (id) left join public.phone_numbers n on n.person_id = p.id where p.name <> 'Second Owner' order by 2;
select 'home', to_jsonb(h) - 'created_at', l.google_maps_link from home h join public.property_locations l on l.property_id = h.id order by h.id;
select 'unit', to_jsonb(r) - 'created_at' from room r order by id;
select 'photo', to_jsonb(p) - 'id' from public.photos p join home h on h.id = p.property_id order by path;
select 'stay', to_jsonb(s) - 'created_at' from stay s order by id;
select 'payment', to_jsonb(p) - 'id' - 'created_at' - 'answered_at', case when p.status = 'waiting' then p.id::text else p.created_at || ' ' || p.answered_at end from public.payments p join stay s on s.id = p.tenancy_id order by p.reference;
select 'contract', c.terms, g.signer_id, g.signed_at from public.contracts c join stay s on s.id = c.tenancy_id join public.signatures g on g.contract_id = c.id order by s.id, g.signer_id;
select 'visit', to_jsonb(v) - 'created_at' - 'link_hash' from public.viewings v join room r on r.id = v.unit_id order by v.id;
select 'application', to_jsonb(a) - 'id' - 'created_at' from public.applications a join room r on r.id = a.unit_id;
select 'cost', to_jsonb(c) - 'id' - 'created_at' from public.costs c join home h on h.id = c.property_id order by spent_on, note;
SQL
}
# Everything that must stay the same: log ins, the made-up own home and the second owner's home.
others() { run -At <<SQL
select id, email, encrypted_password, email_confirmed_at from auth.users order by id;
select i.id, i.user_id, i.identity_data from auth.identities i order by i.id;
select * from public.properties where id in ('$own', 'a0000000-0000-4000-8000-000000000005') order by id;
select * from public.property_locations where property_id in ('$own', 'a0000000-0000-4000-8000-000000000005') order by 1;
select * from public.units where property_id in ('$own', 'a0000000-0000-4000-8000-000000000005') order by id;
select * from public.photos where property_id in ('$own', 'a0000000-0000-4000-8000-000000000005') order by id;
select * from public.costs where property_id in ('$own', 'a0000000-0000-4000-8000-000000000005') order by id;
select v.* from public.viewings v join public.units u on u.id = v.unit_id where property_id = '$own';
SQL
}
everything() { sample; others; run -At -c "select id, name from public.properties order by id" -c "select id, status from public.payments order by id"; }
mess() { run <<SQL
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
update profiles set name = 'Other name' where id = (select id from auth.users where email = 'joseph@example.com');
update viewings set status = 'declined' where visitor_name = 'Grace (sample)';
update applications set status = 'declined';
update profiles set name = 'New name' where id = (select id from auth.users where email = 'rehema@example.com');
update phone_numbers set phone = '0700 000 098' where person_id = (select id from auth.users where email = 'juma@example.com');
SQL
}
clean() { run -c "delete from properties where name = 'Tester home of Joseph'"; run -c "alter table payments disable trigger never_delete; alter table tenancies disable trigger never_delete;
  delete from payments where tenancy_id in (select t.id from tenancies t join units u on u.id = t.unit_id where u.property_id = '$added'); delete from tenancies where unit_id in (select id from units where property_id = '$added');
  alter table payments enable trigger never_delete; alter table tenancies enable trigger never_delete;
  delete from costs where property_id in ('$own', '$added'); delete from properties where id in ('$own', '$added')"; run -f supabase/seed.sql; }
back() { run -f supabase/put-sample-data-back.sql; }

clean
fresh=$(sample)
[ "$(wc -l <<<"$fresh")" -gt 150 ] || { echo "FAIL the sample data was not read"; exit 1; }
mess || exit 1
logins=$(others)
[ "$(sample)" != "$fresh" ] && echo "PASS the mess is a real mess" || { echo "FAIL the mess changed nothing"; failed=1; }
answer=$(back -At 2>&1); echo "     $answer"
check "the sample data is exactly as in seed.sql" "$fresh" "$(sample)"
check "log ins, the own home and the second owner did not change" "$logins" "$(others)"
check "the testers' homes are gone, and nothing else" "$(run -At -c "select count(*) from properties")" "9"
check "a confirmed payment still cannot be deleted" "$(run -At -c "delete from payments where status = 'confirmed'" 2>&1 | grep -c ERROR)" "1"
back >/dev/null; check "a second time gives the same" "$fresh$logins" "$(sample)$(others)"

# If anything else would change, everything is cancelled.
for harm in "update public.units set monthly_rent = monthly_rent + 1 where property_id = '$own'" "update auth.users set encrypted_password = 'x' where email = 'rehema@example.com'" "delete from public.costs where property_id = '$own'"; do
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
clean
[ $failed = 0 ] && echo "All good" || echo "Something failed"
exit $failed
