// The database works out "paid until" and "still owes" itself, to protect the paid time. This compares it with lib/rent.ts, which every page uses.
// 400 made-up stays, on the practice copy only. Nothing is kept.
import { execFileSync } from "node:child_process";
import { rentStatus } from "../lib/rent.ts";

let seed = 7;
const pick = (from, to) => from + ((seed = (seed * 48271) % 2147483647) % (to - from + 1));
const day = (number) => new Date(Date.UTC(2024, 0, 1) + number * 86_400_000).toISOString().slice(0, 10);

const cases = Array.from({ length: 400 }, (_, n) => {
  // Many of them start at the end of a month, where the sums are hard.
  const first = n % 3 ? pick(0, 700) : (Date.UTC(2024 + (n % 2), pick(1, 12), 0) - Date.UTC(2024, 0, 1)) / 86_400_000 - pick(0, 2);
  const rent = pick(1, 9) * 50_000;
  const payments = Array.from({ length: pick(0, 6) }, (_, i) => ({ id: `${i}`, amount: pick(1, 8) * 50_000 * pick(1, 3), status: ["confirmed", "confirmed", "not received"][pick(0, 2)] }));
  const fixed = payments.find(({ status }) => status === "confirmed");
  if (fixed && n % 4 === 0) payments.push({ id: "c", amount: pick(0, 5) * 50_000, status: "confirmed", corrects: fixed.id });
  return { n, start: day(first), left: day(first + pick(0, 800)), rent, monthsPerPayment: [3, 6, 12][n % 3], payments };
});
const today = "2026-12-29";
for (const one of cases) if (one.left > today) one.left = today;

const query = `begin;
set local session_replication_role = replica;
create temporary table sent on commit drop as select value as v, gen_random_uuid() as id from jsonb_array_elements('${JSON.stringify(cases)}');
alter table public.tenancies drop constraint one_tenancy_at_a_time;
insert into public.tenancies (id, unit_id, tenant_id, home_name, unit_name, start_on, end_on, monthly_rent, months_per_payment, moved_out_on, move_out_reason)
  select s.id, (select id from public.units limit 1), (select id from public.profiles where role = 'tenant' limit 1), 'x', 'x', (v ->> 'start')::date, (v ->> 'start')::date + 364, (v ->> 'rent')::int, (v ->> 'monthsPerPayment')::int, (v ->> 'left')::date, 'x' from sent s;
create temporary table paid on commit drop as select s.id as stay, p ->> 'id' as nr, gen_random_uuid() as id, p from sent s, jsonb_array_elements(v -> 'payments') p;
insert into public.payments (id, tenancy_id, amount, method, reference, paid_on, status, reason, recorded_by, corrects)
  select a.id, stay, (p ->> 'amount')::int, 'M-Pesa', a.id::text, '2026-01-01', p ->> 'status', case when p ->> 'status' <> 'confirmed' or p ? 'corrects' then 'x' end, (select id from public.profiles limit 1),
    (select b.id from paid b where b.stay = a.stay and b.nr = a.p ->> 'corrects') from paid a;
select (v ->> 'n') || '|' || coalesce(private.paid_until(id)::text, '') || '|' || private.owed_after_leaving(id) from sent order by (v ->> 'n')::int;
rollback;`;
const answers = execFileSync("psql", ["postgresql://postgres:postgres@127.0.0.1:24322/postgres", "-XAtq", "-v", "ON_ERROR_STOP=1"], { input: query, encoding: "utf8" }).trim().split("\n");

let bad = 0;
cases.forEach((one, i) => {
  const { paidUntil, owed } = rentStatus({ ...one, movedOutOn: one.left }, one.payments, today);
  const wanted = `${one.n}|${paidUntil ?? ""}|${owed}`;
  if (answers[i] === wanted) return;
  bad++;
  if (bad < 6) console.log(`FAIL wanted ${wanted}, got ${answers[i]}`, JSON.stringify(one));
});
console.log(bad ? `FAIL ${bad} of ${cases.length} sums are different` : `PASS the database and lib/rent.ts agree in ${cases.length} cases`);
process.exitCode = bad ? 1 : 0;
