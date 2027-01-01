#!/bin/bash
# Visits, applications, contracts and moving out in the database, on the practice copy only: npm run test:visits
# First every rule, one step after another. Then two taps and two phones at the same moment.
set -uo pipefail
cd "$(dirname "$0")/.."
db=postgresql://postgres:postgres@127.0.0.1:24322/postgres
run() { psql $db -Xq -v ON_ERROR_STOP=1 "$@"; }
failed=0
check() { if [ "$2" = "$3" ]; then echo "PASS $1"; else echo "FAIL $1: wanted \"$2\", got \"$3\""; failed=1; fi; }

for file in rules visits moved-out staying; do
  report=$(run -f tests/$file.sql 2>&1 | grep -v CONTEXT)
  echo "$report" | sed 's/.*REPORT/'"$file"'/' | cut -c1-300
  grep -q ' 0 failed' <<<"$report" || failed=1
done

E='b0000000-0000-4000-8000-0000000000'
code() { printf '%s%043d' "$1" 0 | cut -c1-43; }
as() { # as <email name> <question>: the answer, as that person
  run -At -c "begin" -c "select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true) is null from auth.users where email = '$1@example.com'" -c "set local role authenticated" -c "$2" -c "commit" 2>&1 | grep -Ev '^f$|^CONTEXT|^PL/pgSQL' | tail -1
}
# Everyone waits behind a lock, and starts at the same moment when it opens.
together() { # together <name> <question> [<name> <question>]...
  run -c "begin" -c "select pg_advisory_xact_lock(hashtextextended('homes', 0))" -c "select pg_sleep(0.7)" -c "commit" >/dev/null &
  sleep 0.2
  local n=0 dir; dir=$(mktemp -d)
  while [ $# -gt 0 ]; do as "$1" "$2" >"$dir/$n" & n=$((n + 1)); shift 2; done
  wait
  cat "$dir"/* | sort | tr '\n' ' ' | sed 's/ $//'; rm -r "$dir"
}
# The first one keeps its work open for a moment, while the second one starts and waits for it.
race() { # race <name> <question> <name> <question>
  local dir; dir=$(mktemp -d)
  as "$1" "$2; select null where pg_sleep(0.5) is null" >"$dir/0" & sleep 0.25; as "$3" "$4" >"$dir/1"; wait
  cat "$dir"/* | sed 's/^ERROR:  This move-in was cancelled/pay: cancelled/' | sort | tr '\n' ' ' | sed 's/ $//'; rm -r "$dir"
}
fresh() {
  run -f supabase/seed.sql
  run -c "delete from auth.users where email like 'phone%@example.com'" -c "insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data) select gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'phone' || n || '@example.com', '{\"name\": \"New\"}' from generate_series(1, 2) n" \
    -c "insert into phone_numbers select id, '0711 000 009' from auth.users where email like 'phone%@example.com'"
}
invite() { as "$1" "select make_invite('$E$2', '$(code "$3")') is not null" >/dev/null; }
apply() { echo "select send_application('invite', '$(code "$1")', '2027-01-15', 1, $2, $3, null, null)"; }
of() { echo "(select id from applications where unit_id = '$E$1' and applicant_id = (select id from profiles where id = applicant_id and name = 'New') order by created_at limit 1)"; }
count() { run -At -c "select count(*) from $1"; }

fresh; invite owner 60 A
check "two taps on Send application make one application" "sent sent" "$(together phone1 "$(apply A 450000 6)" phone1 "$(apply A 450000 6)")"
check "it is there once" "1" "$(count "applications where unit_id = '${E}60'")"
check "two taps on Accept both say yes" "done done" "$(together owner "select accept_application($(of 60), '${E}60')" owner "select accept_application($(of 60), '${E}60')")"
check "and make one tenancy" "1" "$(count "tenancies where unit_id = '${E}60'")"
check "two taps on Cancel both say yes" "done done" "$(together owner "select cancel_tenancy((select id from tenancies where unit_id = '${E}60'), 'x', false)" owner "select cancel_tenancy((select id from tenancies where unit_id = '${E}60'), 'x', false)")"

fresh; invite owner 60 A
check "two people with one invite: one gets in" "sent used" "$(together phone1 "$(apply A 450000 6)" phone2 "$(apply A 450000 6)")"

fresh; invite owner 60 A; as phone1 "$(apply A 450000 6)" >/dev/null; invite owner 60 B; as phone2 "$(apply B 450000 6)" >/dev/null
mine() { echo "(select a.id from applications a where a.applicant_id = '$(run -At -c "select id from auth.users where email = '$1@example.com'")' and unit_id = '$E$2')"; }
check "two phones accept two people for one home: one wins" "answered done" "$(together owner "select accept_application($(mine phone1 60), '${E}60')" owner "select accept_application($(mine phone2 60), '${E}60')")"
check "one tenancy" "1" "$(count "tenancies where unit_id = '${E}60'")"
check "one accepted, one declined because the home is taken" "accepted declined-taken" "$(run -At -c "select string_agg(concat_ws('-', status, closed), ' ' order by status) from applications where unit_id = '${E}60'")"

fresh; invite owner 60 A; invite joseph 82 B; as phone1 "$(apply A 450000 6)" >/dev/null; as phone1 "$(apply B 100000 3)" >/dev/null
check "two owners accept the same person: one wins, the other reads why" "done has home" "$(together owner "select accept_application($(mine phone1 60), '${E}60')" joseph "select accept_application($(mine phone1 82), '${E}82')")"
check "one home for that person" "1" "$(count "tenancies t join auth.users u on u.id = t.tenant_id where u.email = 'phone1@example.com'")"

fresh; invite owner 60 A; as phone1 "$(apply A 450000 6)" >/dev/null
check "accept and decline at once: one answer stays" "answered done" "$(together owner "select accept_application($(mine phone1 60), '${E}60')" owner "select decline_application($(mine phone1 60))")"

fresh; invite owner 60 A; as phone1 "$(apply A 450000 6)" >/dev/null; as owner "select accept_application($(mine phone1 60), '${E}60')" >/dev/null
home=$(run -At -c "select id from tenancies where unit_id = '${E}60'")
for who in owner phone1; do as $who "select sign_contract((select id from contracts where tenancy_id = '$home'))" >/dev/null; done
together owner "select cancel_tenancy('$home', 'x', true)" phone1 "with sent as (insert into payments (tenancy_id, amount, method, paid_on) values ('$home', 5000, 'Cash', '2026-12-29') returning 1) select 'sent'" >/dev/null
check "a payment and a cancel at the same moment never both count" "1" "$(run -At -c "select (cancelled_at is not null)::int + (select count(*) from payments where tenancy_id = t.id) from tenancies t where id = '$home'")"

# Two people at the same moment, each pair in both orders. Exactly one wins, and the other gets an answer that the page can explain.
accepted() { fresh; invite owner 60 A; as phone1 "$(apply A 450000 6)" >/dev/null; as owner "select accept_application($(mine phone1 60), '${E}60')" >/dev/null
  home=$(run -At -c "select id from tenancies where unit_id = '${E}60'"); paper=$(run -At -c "select id from contracts where tenancy_id = '$home'"); as owner "select sign_contract('$paper')" >/dev/null
  change="select 'change: ' || change_contract('$paper', '2027-01-20', 460000, 6)" sign="select 'sign: ' || sign_contract('$paper')" stop="select 'stop: ' || cancel_tenancy('$home', 'x', false)" stop_signed="select 'stop: ' || cancel_tenancy('$home', 'x', true)"
  pay="with sent as (insert into payments (tenancy_id, amount, method, paid_on) values ('$home', 5000, 'Cash', '2026-12-29') returning 1) select 'pay: done' from sent"; }
state() { run -At -c "select concat_ws(' ', 'version ' || contract_version, case when signed_at is not null then 'signed' end, case when cancelled_at is not null then 'cancelled' end, (select count(*) from payments where tenancy_id = t.id) || ' paid') from tenancies t where id = '$home'"; }
accepted; check "Daudi signs, and Amina changes a moment later: the signature wins" "change: signed sign: done, version 1 signed 0 paid" "$(race phone1 "$sign" owner "$change"), $(state)"
accepted; check "Amina changes, and Daudi signs a moment later: the change wins" "change: done sign: changed, version 2 0 paid" "$(race owner "$change" phone1 "$sign"), $(state)"
accepted; check "Daudi signs, and Amina cancels a moment later: the signature wins" "sign: done stop: signed, version 1 signed 0 paid" "$(race phone1 "$sign" owner "$stop"), $(state)"
accepted; check "Amina cancels, and Daudi signs a moment later: the cancel wins" "sign: cancelled stop: done, version 1 cancelled 0 paid" "$(race owner "$stop" phone1 "$sign"), $(state)"
accepted; as phone1 "$sign" >/dev/null; check "Daudi pays, and Amina cancels a moment later: the payment wins" "pay: done stop: waiting, version 1 signed 1 paid" "$(race phone1 "$pay" owner "$stop_signed"), $(state)"
accepted; as phone1 "$sign" >/dev/null; check "Amina cancels, and Daudi pays a moment later: the cancel wins" "pay: cancelled stop: done, version 1 signed cancelled 0 paid" "$(race owner "$stop_signed" phone1 "$pay"), $(state)"
accepted; check "both cancel at once: one wins, the other reads that" "done already" "$(race owner "$stop" phone1 "${stop/x/y}" | sed 's/stop: //g; s/already done/done already/')"
accepted; check "Amina changes on two phones: one new version" "change: changed change: done, version 2 0 paid" "$(race owner "$change" owner "${change/460000/470000}"), $(state)"
accepted; as phone1 "$sign" >/dev/null; check "two taps on Sign make one signature" "2" "$(run -At -c "select count(*) from signatures where contract_id = '$paper'")"

# Moved out. Each pair in both orders, and exactly one wins.
B="'c0000000-0000-4000-8000-000000000004'"
out="select 'out: ' || mark_moved_out($B, '2026-12-28', 'x')" undo="select 'undo: ' || undo_moved_out($B)"
money() { echo "with sent as (insert into payments (tenancy_id, amount, method, reference, paid_on) values ($B, $1, '$2', $3, '2026-12-29') returning 1) select 'pay: done' from sent"; }
short() { sed -E 's/^ERROR:  (The owner marked|This is more|duplicate key|Old rent is only).*/pay: \1/' | sort | tr '\n' ' ' | sed 's/ $//'; }
both() { local dir; dir=$(mktemp -d); as "$1" "$2; select null where pg_sleep(0.5) is null" >"$dir/0" & sleep 0.25; as "$3" "$4" >"$dir/1"; wait; cat "$dir"/* | short; rm -r "$dir"; }
at_once() { local dir; dir=$(mktemp -d); as "$1" "$2" >"$dir/0" & as "$3" "$4" >"$dir/1" & wait; cat "$dir"/* | short; rm -r "$dir"; }
baraka() { run -At -c "select concat_ws(' ', case when moved_out_on is null then 'lives there' else 'left' end, (select sum(amount) from payments where tenancy_id = t.id), (select count(*) from move_outs where tenancy_id = t.id and undone_at is null)) from tenancies t where id = $B"; }
gone() { fresh; as owner "$out" >/dev/null; }
fresh; check "Baraka pays, and Amina marks a moment later: the payment wins" "out: waiting pay: done, lives there 900000 0" "$(both baraka "$(money 450000 Cash null)" owner "$out"), $(baraka)"
fresh; check "Amina marks, and Baraka pays a moment later: no payment is lost in between" "out: done pay: The owner marked, left 450000 1" "$(both owner "$out" baraka "$(money 450000 Cash null)"), $(baraka)"
fresh; check "Moved out on two phones, with another day: one wins" "out: already out: done, left 450000 1" "$(both owner "$out" owner "${out/12-28/12-27}"), $(baraka)"
gone; check "two taps on Undo" "undo: done undo: done, lives there 450000 0" "$(both owner "$undo" owner "$undo"), $(baraka)"
gone; check "old rent on two phones, both the whole amount in cash: one counts" "pay: This is more pay: done, left 600000 1" "$(both owner "$(money 150000 Cash null)" owner "$(money 150000 Cash null)"), $(baraka)"
gone; check "the same at exactly the same moment" "pay: This is more pay: done, left 600000 1" "$(at_once owner "$(money 150000 Cash null)" owner "$(money 150000 Cash null)"), $(baraka)"
gone; check "old rent on two phones, two parts that are too much together: one counts" "pay: This is more pay: done, left 550000 1" "$(both owner "$(money 100000 Cash null)" owner "$(money 100000 Bank "'SLIP-1'")"), $(baraka)"
gone; check "old rent on two phones, the same M-Pesa reference: one counts" "pay: done pay: duplicate key, left 500000 1" "$(both owner "$(money 50000 M-Pesa "'OLD-1'")" owner "$(money 50000 M-Pesa "'old-1 '")"), $(baraka)"
gone; check "old rent, and an undo a moment later: both count" "pay: done undo: done, lives there 600000 0" "$(both owner "$(money 150000 Cash null)" owner "$undo"), $(baraka)"
gone; check "an undo, and old rent a moment later: only the undo" "pay: Old rent is only undo: done, lives there 450000 0" "$(both owner "$undo" owner "$(money 150000 Cash null)"), $(baraka)"
asked() { gone; invite owner 32 A; as phone1 "$(apply A 150000 3)" >/dev/null; accept="select 'accept: ' || accept_application($(mine phone1 32), '${E}32')"; }
living() { run -At -c "select string_agg(p.name, ' ') from tenancies t join profiles p on p.id = t.tenant_id where unit_id = '${E}32' and moved_out_on is null"; }
asked; check "a new tenant, and an undo a moment later: the new tenant stays" "accept: done undo: taken, New" "$(both owner "$accept" owner "$undo"), $(living)"
asked; check "an undo, and a new tenant a moment later: Baraka stays" "accept: answered undo: done, Baraka (sample)" "$(both owner "$undo" owner "$accept"), $(living)"
check "the application reads that the tenant stays" "declined staying" "$(run -At -c "select status || ' ' || closed from applications where unit_id = '${E}32'")"
asked; at_once owner "$accept" owner "$undo" >/dev/null; check "at exactly the same moment: one person lives there" "1" "$(count "tenancies where unit_id = '${E}32' and moved_out_on is null")"

# Staying or leaving. Asha is paid until 31 May 2027 and chose a last day. Each pair in both orders.
A="'c0000000-0000-4000-8000-000000000001'" M='b0000000-0000-4000-8000-000000000010'
stays="select 'stay: ' || stay_or_leave($A, null)" later="select 'later: ' || stay_or_leave($A, '2027-04-30')" left="select 'out: ' || mark_moved_out($A, '2026-12-29', 'x')"
leaving() { fresh; as asha "select stay_or_leave($A, '$1')" >/dev/null; as owner "update units set on_public_list = true where id = '$M'" >/dev/null; }
guest() { leaving 2027-02-28; run -c "truncate private.visit_tries"
  run -At -c "set role service_role" -c "select ask_visit('$(code V)', '$M', 'Lulu', '0711 000 009', '2027-01-08', '10:00', 'race')" >/dev/null
  as owner "select answer_visit((select id from viewings where visitor_name = 'Lulu'), true)" >/dev/null
  apply="select 'apply: ' || send_application('visit', '$(code V)', '$1', 1, 600000, 6, null, null)"; }
asha() { run -At -c "select concat_ws(' ', case when moved_out_on is null then 'lives there' else 'left' end, coalesce(private.leaving_on(t.id)::text, 'no last day'), case when on_public_list then 'listed' else 'not listed' end, (select status || coalesce(' ' || closed, '') from applications where unit_id = u.id)) from tenancies t join units u on u.id = t.unit_id where t.id = $A"; }
leaving 2026-12-29; check "Asha stays, and Amina marks a moment later: Asha stays" "out: staying stay: done, lives there no last day not listed" "$(both asha "$stays" owner "$left"), $(asha)"
leaving 2026-12-29; check "Amina marks, and Asha stays a moment later: Asha has left" "out: done stay: out, left no last day listed" "$(both owner "$left" asha "$stays"), $(asha)"
leaving 2026-12-29; at_once asha "$stays" owner "$left" >/dev/null; check "at exactly the same moment: one of the two counts" "1" "$(run -At -c "select (moved_out_on is not null)::int + (select count(*) from stay_answers where tenancy_id = t.id and last_on is null) from tenancies t where id = $A")"
# Paying after "I am leaving" means staying once it is confirmed. Asha's last day is today.
next6="with sent as (insert into payments (tenancy_id, amount, method, paid_on) values ($A, 3600000, 'Cash', '2026-12-28') returning 1) select 'pay: done' from sent"
yes="with said as (update payments set status = 'confirmed' where tenancy_id = $A and status = 'waiting' returning 1) select 'confirm: done' from said"
leaving 2026-12-29; check "Asha pays, and Amina marks a moment later: the payment wins" "out: waiting pay: done, lives there 2026-12-29 listed" "$(both asha "$next6" owner "$left"), $(asha)"
check "and Amina confirms it: Asha stays" "confirm: done, lives there no last day not listed" "$(as owner "$yes"), $(asha)"
leaving 2026-12-29; check "Amina marks, and Asha pays a moment later: no money is lost in between" "out: done pay: The owner marked, left no last day listed" "$(both owner "$left" asha "$next6"), $(asha)"
leaving 2026-12-29; at_once asha "$next6" owner "$left" >/dev/null; check "at exactly the same moment: one of the two counts" "1" "$(run -At -c "select (moved_out_on is not null)::int + (select count(*) from payments where tenancy_id = t.id and status = 'waiting') from tenancies t where id = $A")"
leaving 2026-12-29; as asha "$next6" >/dev/null; check "Amina confirms, and marks on another phone a moment later: Asha stays" "confirm: done out: staying, lives there no last day not listed" "$(both owner "$yes" owner "$left"), $(asha)"
leaving 2026-12-29; as asha "$next6" >/dev/null; check "Amina marks, and confirms on another phone a moment later: Asha stays" "confirm: done out: waiting, lives there no last day not listed" "$(both owner "$left" owner "$yes"), $(asha)"
leaving 2026-12-29; both asha "$next6" asha "$later" >/dev/null; as owner "$yes" >/dev/null; check "Asha pays, and chooses a new day a moment later: the last word is leaving" "lives there 2027-04-30 listed" "$(asha)"
leaving 2026-12-29; both asha "$later" asha "$next6" >/dev/null; as owner "$yes" >/dev/null; check "Asha chooses a new day, and pays a moment later: the last word is staying" "lives there no last day not listed" "$(asha)"
leaving 2027-02-28; check "two taps on I am staying save one answer" "stay: done stay: done, 2" "$(both asha "$stays" asha "$stays"), $(count stay_answers)"
guest 2027-03-01; check "a guest applies, and the day moves later a moment later: the application stays open" "apply: sent later: done, lives there 2027-04-30 listed waiting" "$(both phone1 "$apply" asha "$later"), $(asha)"
guest 2027-03-01; check "the day moves later, and a guest applies a moment later: the guest chooses a later day" "apply: day later: done, lives there 2027-04-30 listed" "$(both asha "$later" phone1 "$apply"), $(asha)"
guest 2027-03-01; check "a guest applies, and Asha stays a moment later: a kind answer" "apply: sent stay: done, lives there no last day not listed declined staying" "$(both phone1 "$apply" asha "$stays"), $(asha)"
guest 2027-03-01; check "Asha stays, and a guest applies a moment later: nothing is sent" "apply: gone stay: done, lives there no last day not listed" "$(both asha "$stays" phone1 "$apply"), $(asha)"

# All or nothing: when the last part of accepting fails, no part stays.
fresh; invite owner 60 A; as phone1 "$(apply A 450000 6)" >/dev/null; invite owner 60 B; as phone2 "$(apply B 450000 6)" >/dev/null
run -c "create function public.harm() returns trigger language plpgsql as \$\$ begin if new.closed = 'taken' then raise exception 'broken'; end if; return new; end \$\$" -c "create trigger harm before update on public.applications for each row execute function public.harm()"
as owner "select accept_application($(mine phone1 60), '${E}60')" >/dev/null
check "a failure at the end keeps nothing" "0 true waiting waiting" "$(run -At -c "select concat_ws(' ', (select count(*) from tenancies where unit_id = '${E}60'), (select on_public_list::text from units where id = '${E}60'), (select string_agg(status, ' ') from applications where unit_id = '${E}60'))")"
run -c "drop trigger harm on public.applications" -c "drop function public.harm()"
fresh; run -c "delete from auth.users where email like 'phone%@example.com'"
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/sums.mjs || failed=1
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/stay-sums.mjs || failed=1
[ $failed = 0 ] && echo "All good" || echo "Something failed"
exit $failed
