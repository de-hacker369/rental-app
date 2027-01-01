// Staying or leaving: each scene sets a day and what happened before it, and names the pages to look at. For the checks at every width, and for the pictures.
import { freshData, setDay, sql } from "./tools.mjs";

export const stay = (n) => `c0000000-0000-4000-8000-0000000000${n}`;
export const unit = (n) => `b0000000-0000-4000-8000-0000000000${n}`;
const tenantPage = (n) => `/owner/tenants/${stay(n)}`;
/** As this tenant: null is "I am staying", a day is the last day. Gives the answer of the database. */
export const answer = (n, day) =>
  sql(`begin; select set_config('request.jwt.claims', json_build_object('sub', tenant_id)::text, true) from tenancies where id = '${stay(n)}'; set local role authenticated; select stay_or_leave('${stay(n)}', ${day ? `'${day}'` : "null"}); commit`).split("\n").at(-1);
export const pay = (n, amount, status, on, reference = `S-${n}-${amount}-${on}`) =>
  sql(`insert into payments (tenancy_id, amount, method, reference, paid_on, status, recorded_by, reason) select id, ${amount}, 'M-Pesa', '${reference}', '${on}', '${status}', tenant_id, ${status === "not received" ? "'The money did not come'" : "null"} from tenancies where id = '${stay(n)}' returning id`).split("\n")[0];
export const mbezi = sql(`select id from units where property_id = (select property_id from units u join tenancies t on t.unit_id = u.id where t.id = '${stay("01")}')`).split("\n")[0];
export const list = (id = mbezi) => sql(`update units set on_public_list = true where id = '${id}'`);
export const visit = (name, status = "waiting", closed = null, token = name) =>
  sql(`insert into viewings (unit_id, visitor_name, visitor_phone, visit_on, visit_at, status, closed, link_hash) values ('${mbezi}', '${name} (sample)', '0700 000 077', '2027-01-08', '10:00', '${status}', ${closed ? `'${closed}'` : "null"}, encode(sha256('${token.padEnd(43, "x")}'::bytea), 'hex')) returning id`).split("\n")[0];
/** Daudi applied for Mbezi House, after a visit. */
export const apply = (moveIn) =>
  sql(`insert into applications (unit_id, applicant_id, viewing_id, move_in_on, people) select '${mbezi}', u.id, '${visit("Daudi", "accepted")}', '${moveIn}', 2 from auth.users u join profiles p on p.id = u.id where p.name like 'Daudi%' returning id`).split("\n")[0];

const scene = (name, day, before, pages) => ({ name, pages, set() { freshData(); setDay(day); return before?.() ?? {}; } });
/** A page can need an id that is made in "before". */
export const scenes = [
  scene("before", "2027-01-05", null, [["juma", "/tenant", "question"], ["owner", tenantPage("02"), "no-answer"], ["juma", "/tenant/leave", "leave-form"], ["asha", "/tenant/contract", "contract"]]),
  scene("staying", "2027-01-05", () => void answer("02", null), [["juma", "/tenant?now=staying", "staying"], ["owner", tenantPage("02"), "staying-owner"]]),
  scene("leaving", "2026-12-29", () => {
    answer("01", "2027-02-28");
  }, [["asha", "/tenant?now=leaving", "leaving"], ["asha", "/tenant/leave", "change-day"], ["owner", "/owner", "first-leaves"], ["owner", tenantPage("01"), "find-new"], ["owner", `${tenantPage("01")}/moved-out`, "too-early"]]),
  scene("listed", "2026-12-29", () => {
    answer("01", "2027-02-28");
    list();
    return { visit: visit("Grace"), application: apply("2027-03-01") };
  }, [["owner", tenantPage("01"), "listed"], ["owner", ({ visit }) => `/owner/requests/visits/${visit}`, "visit"], ["owner", ({ application }) => `/owner/requests/applications/${application}`, "application"], ["visitor", `/homes/${sql(`select property_id from units where id = '${mbezi}'`)}`, "guest-home"]]),
  scene("stays-after-all", "2026-12-29", () => {
    answer("01", "2027-02-28");
    list();
    visit("Grace");
    answer("01", null);
  }, [["owner", "/owner", "first-stays"], ["owner", tenantPage("01"), "who-to-tell"], ["visitor", `/visit/${"Grace".padEnd(43, "x")}`, "guest-stays"]]),
  // Asha pays for the time after the last day, and it waits.
  scene("paid-after", "2027-05-25", () => {
    answer("01", "2027-05-31");
    list();
    pay("01", 3600000, "waiting", "2027-05-20");
  }, [["asha", "/tenant", "paid-after"], ["asha", "/tenant/leave", "paid-after-leave"], ["owner", "/owner", "paid-after-first"], ["owner", tenantPage("01"), "paid-after-owner"], ["owner", `${tenantPage("01")}/moved-out`, "paid-after-moved-out"]]),
  // Rehema's payment already waited.
  scene("waited-before", "2026-12-29", () => void answer("05", "2026-12-31"), [["rehema", "/tenant", "waited-before"], ["rehema", "/tenant/leave", "waited-before-leave"], ["owner", tenantPage("05"), "waited-before-owner"]]),
  scene("last-day", "2026-12-29", () => {
    answer("01", "2027-02-28");
    setDay("2027-03-02");
  }, [["owner", "/owner", "first-last-day"], ["owner", tenantPage("01"), "last-day"], ["asha", "/tenant", "last-day-tenant"], ["owner", `${tenantPage("01")}/moved-out`, "last-day-form"]]),
  scene("due", "2027-02-02", null, [["juma", "/tenant", "due"], ["owner", tenantPage("02"), "due-owner"], ["owner", "/owner/rent", "due-rent"], ["owner", "/owner", "due-first"]]),
  scene("late", "2027-02-10", null, [["juma", "/tenant", "late"], ["owner", tenantPage("02"), "late-owner"]]),
  scene("meet", "2027-02-21", null, [["juma", "/tenant", "meet"], ["owner", tenantPage("02"), "meet-owner"], ["owner", "/owner", "meet-many"], ["juma", "/tenant/leave", "late-leave"]]),
  scene("meet-one", "2026-12-29", null, [["owner", "/owner", "meet-one"], ["owner", tenantPage("04"), "meet-baraka"], ["baraka", "/tenant", "meet-baraka-tenant"]]),
  scene("late-leaving", "2027-02-21", () => void answer("02", "2027-02-28"), [["juma", "/tenant", "late-leaving"], ["owner", tenantPage("02"), "late-leaving-owner"]]),
  scene("part", "2027-02-21", () => void pay("02", 700000, "confirmed", "2027-02-21"), [["juma", "/tenant", "part"], ["juma", "/tenant/leave", "part-leave"], ["juma", "/tenant/pay", "part-pay"], ["owner", tenantPage("02"), "part-owner"]]),
  scene("second-time", "2027-02-21", () => {
    answer("02", "2027-02-28");
    answer("02", null);
  }, [["juma", "/tenant/leave", "second-time"]]),
  scene("sent", "2027-02-21", () => void pay("02", 1050000, "waiting", "2027-02-21"), [["juma", "/tenant", "sent"], ["owner", tenantPage("02"), "sent-owner"]]),
  scene("not-received", "2027-02-05", () => void pay("02", 1050000, "not received", "2027-02-02"), [["juma", "/tenant", "not-received"]]),
];
