// The database decides which last day a tenant can choose. This compares it with lib/staying.ts and lib/rent.ts, which every page uses.
// 800 made-up stays with up to 12 things that happen on different days, on the practice copy only. Nothing is kept.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";

// The app's files import each other without ".ts", and the sentences are a folder with an index.
const full = (name, from) => (existsSync(new URL(`${name}.ts`, from)) ? `${name}.ts` : `${name}/index.ts`);
registerHooks({ resolve: (name, context, next) => next(/^\.\.?\//.test(name) && !/\.\w+$/.test(name) ? full(name, context.parentURL) : name, context) });
const { rentDetails, toDate, toDayNumber } = await import("../lib/rent.ts");
const { checkLastDay, leavingOf, stayOf } = await import("../lib/staying.ts");

let seed = 11;
const pick = (from, to) => from + ((seed = (seed * 48271) % 2147483647) % (to - from + 1));
const add = (day, days) => toDate(toDayNumber(day) + days);

const cases = Array.from({ length: 800 }, (_, n) => {
  // One in three starts on the 28th to the 31st, where the sums are hard.
  const start = n % 3 ? add("2027-01-01", pick(0, 400)) : toDate(Date.UTC(2027, pick(1, 14), 0) / 86_400_000 - pick(0, 3));
  const rent = 100_000;
  const monthsPerPayment = [3, 3, 6, 12][n % 4];
  const stay = { n, start, rent, monthsPerPayment };
  const steps = [];
  const payments = [];
  const answers = [];
  let day = start;
  let moveOut = null;
  for (let i = 0; i < 12; i++) {
    const before = stayOf(stay, answers, moveOut, payments, day);
    // The days around the end of the paid time and around the latest day are the interesting ones.
    const what = pick(1, 13);
    const waiting = payments.find(({ status }) => status === "waiting");
    const step = { day };
    if (what <= 4) {
      const last = [before.latest, add(before.latest, 1), add(before.latest, -pick(1, 20)), add(day, pick(-1, 60)), before.on ?? day][pick(0, 4)];
      step.leave = last;
      const problem = checkLastDay(last, { today: day, latest: before.latest, paidUntil: before.paidUntil, on: before.on, monthsPerPayment });
      // The same day again is the second tap, unless a payment was sent in between.
      const sent = payments.map(({ id }) => id);
      const same = last === before.on && last >= day;
      step.said = same ? "done" : last < day ? "day" : problem ? "later" : "done";
      if (step.said === "done" && !(same && sent.every((id) => answers.at(-1).sent_before.includes(id))))
        answers.push({ number: i, last_on: last, paid_until: before.paidUntil, full_rent: last > (before.paidUntil ?? add(start, -1)) && before.again, after_move_out: moveOut, answered_at: "2027-01-01T09:00:00Z", sent_before: sent });
    } else if (what <= 6) {
      step.stay = true;
      step.said = "done";
      if (before.answer !== "staying") answers.push({ number: i, last_on: null, paid_until: before.paidUntil, full_rent: false, after_move_out: moveOut, answered_at: "2027-01-01T09:00:00Z", sent_before: payments.map(({ id }) => id) });
    } else if (waiting && what <= 12) {
      // The owner answers the payment that waits. Until then nobody can send another one.
      step.answer = Number(waiting.id);
      waiting.status = step.status = pick(1, 4) === 1 ? "not received" : "confirmed";
    } else if (what <= 12) {
      step.pay = [1, 2, monthsPerPayment, monthsPerPayment, 0.5][pick(0, 4)] * rent;
      step.status = ["confirmed", "waiting", "waiting", "waiting", "not received"][pick(0, 4)];
      payments.push({ id: `${i}`, amount: step.pay, status: step.status, paidOn: (step.paidOn = add(before.on ?? day, pick(-3, 3))) });
    } else {
      step.undone = true;
      moveOut = (moveOut ?? 0) + 1;
    }
    const now = stayOf(stay, answers, moveOut, payments, day);
    const details = rentDetails({ ...stay, leaving: leavingOf(now) }, payments, day);
    step.want = [step.said ?? "-", now.on ?? "", now.latest, now.paidUntil ?? "", details.realUntil ?? "", now.on ? now.fullRent : "", now.staysIfConfirmed].join("|");
    steps.push(step);
    const end = toDayNumber(now.paidUntil ?? start);
    const jump = [0, 1, pick(1, 40), end - toDayNumber(day), end - toDayNumber(day) + pick(1, 4)][pick(0, 4)];
    day = add(day, Math.max(0, jump));
  }
  return { ...stay, steps };
});

const query = `begin;
set local session_replication_role = replica;
alter table public.tenancies drop constraint one_tenancy_at_a_time;
drop index public.one_home_for_a_person;
create temporary table said (n int, i int, got text) on commit drop;
-- Confirms the payment that waits, looks, and takes it back.
create function pg_temp.stays_if_confirmed(stay uuid) returns boolean language plpgsql as $$
declare stays boolean := false;
begin
  if private.leaving_on(stay) is null or not exists (select from public.payments where tenancy_id = stay and status = 'waiting') then return false; end if;
  begin
    update public.payments set status = 'confirmed' where tenancy_id = stay and status = 'waiting';
    stays := private.leaving_on(stay) is null;
    raise exception 'take it back';
  exception when raise_exception then null;
  end;
  return stays;
end $$;
do $$
declare one jsonb; step jsonb; i int; stay uuid; who uuid := (select id from public.profiles where role = 'tenant' limit 1); got text; answer public.stay_answers;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', who, 'role', 'authenticated')::text, true);
  for one in select * from jsonb_array_elements('${JSON.stringify(cases)}') loop
    insert into public.tenancies (unit_id, tenant_id, home_name, unit_name, start_on, end_on, monthly_rent, months_per_payment, signed_at)
      values ((select id from public.units limit 1), who, 'x', 'x', (one ->> 'start')::date, (one ->> 'start')::date + 364, (one ->> 'rent')::int, (one ->> 'monthsPerPayment')::int, now()) returning id into stay;
    i := 0;
    for step in select * from jsonb_array_elements(one -> 'steps') loop
      update private.settings set app_day = (step ->> 'day')::date;
      got := '-';
      if step ? 'leave' then got := public.stay_or_leave(stay, (step ->> 'leave')::date);
      elsif step ? 'stay' then got := public.stay_or_leave(stay, null);
      elsif step ? 'answer' then update public.payments set status = step ->> 'status', reason = case when step ->> 'status' = 'not received' then 'x' end where tenancy_id = stay and reference = step ->> 'answer';
      elsif step ? 'pay' then insert into public.payments (tenancy_id, amount, method, reference, paid_on, status, reason, recorded_by) values (stay, (step ->> 'pay')::int, 'Cash', i::text, (step ->> 'paidOn')::date, step ->> 'status', case when step ->> 'status' = 'not received' then 'x' end, who);
      else insert into public.move_outs (tenancy_id, moved_out_on, reason, undone_at) values (stay, (step ->> 'day')::date, 'x', now() + interval '9 years');
      end if;
      answer := private.stay_answer(stay);
      insert into said values ((one ->> 'n')::int, i, concat_ws('|', got, coalesce(private.leaving_on(stay)::text, ''), private.latest_last_day(stay), coalesce(private.full_until(stay)::text, ''),
        coalesce(private.paid_until(stay)::text, ''), case when private.leaving_on(stay) is not null then answer.full_rent::text else '' end, pg_temp.stays_if_confirmed(stay)::text));
      i := i + 1;
    end loop;
    -- One person, one stay at a time.
    update public.tenancies set moved_out_on = start_on, move_out_reason = 'x' where id = stay;
  end loop;
end $$;
select got from said order by n, i;
rollback;`;
const got = execFileSync("psql", ["postgresql://postgres:postgres@127.0.0.1:24322/postgres", "-XAtq", "-v", "ON_ERROR_STOP=1"], { input: query, encoding: "utf8", maxBuffer: 1e8 }).trim().split("\n");

let bad = 0;
const wanted = cases.flatMap((one) => one.steps.map((step, i) => ({ one, step, i })));
wanted.forEach(({ one, step, i }, at) => {
  if (got[at] === step.want) return;
  if (++bad < 6) console.log(`FAIL stay ${one.n}, step ${i}, wanted ${step.want}, got ${got[at]}`, JSON.stringify({ ...one, steps: one.steps.slice(0, i + 1) }));
});
const kinds = { done: 0, later: 0, day: 0 };
for (const { step } of wanted) if (step.leave) kinds[step.said]++;
const part = (step, at) => step.want.split("|")[at];
const fullRent = wanted.filter(({ step }) => part(step, 5) === "true").length;
// What happened to people who were leaving when the owner confirmed a payment.
const confirmed = wanted.filter(({ one, step, i }) => step.answer !== undefined && step.status === "confirmed" && part(one.steps[i - 1], 1));
const stayed = confirmed.filter(({ step }) => !part(step, 1)).length;
const left = confirmed.length - stayed;
if (Object.values(kinds).some((number) => number < 50) || fullRent < 50 || stayed < 50 || left < 50) { bad++; console.log("FAIL the made-up cases are too easy", kinds, fullRent, stayed, left); }
console.log(bad ? `FAIL ${bad} of ${wanted.length} answers are different` : `PASS staying and leaving: the database and the app agree in ${cases.length} stays and ${wanted.length} steps (${kinds.done} last days saved, ${kinds.later} too late, ${kinds.day} passed, ${stayed} stayed after a confirmed payment, ${left} still left)`);
process.exitCode = bad ? 1 : 0;
