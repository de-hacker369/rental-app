// Sends forbidden extra fields (role, owner, user id, status, price and more) straight to every form and every table.
// Each form is sent twice, on fresh data: once as our page sends it, and once with the extra fields. Both must save exactly the same.
// A new form, a new table or a new column that people may write makes this test fail until it is added here.
import { globSync, readFileSync } from "node:fs";
import { U, emailsTo, freshData, newestLink, ok, run, sql } from "./tools.mjs";

const API = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const password = process.env.TEST_PASSWORD;
if (!["127.0.0.1", "localhost"].includes(new URL(API).hostname)) throw new Error("Only for the practice copy");

const home = (n) => `a0000000-0000-4000-8000-00000000000${n}`;
const unit = (n) => `b0000000-0000-4000-8000-0000000000${n}`;
const tenancy = (n) => `c0000000-0000-4000-8000-0000000000${n}`;
const waitingPayment = "d0000000-0000-4000-8000-000000000001";
const waitingVisit = "e0000000-0000-4000-8000-000000000002";
const newId = "ffffffff-0000-4000-8000-00000000000a";
const token = (letter) => letter.repeat(43);
const idOf = Object.fromEntries(sql("select split_part(email, '@', 1), id from auth.users").split("\n").map((line) => line.split("|")));

/** The sample data starts only when every property is a sample, so the one of this test goes first. */
function fresh() {
  sql(`delete from properties where id = '${newId}'; delete from photo_folders`);
  freshData();
  sql("update viewings set link_hash = encode(sha256(id::text::bytea), 'hex')"); // the sample data makes a new one each time
  sql("alter sequence move_outs_number_seq restart; alter sequence stay_answers_number_seq restart"); // both tries get the same number, so a forged one shows
}

// ------------------------------------------------------------------ the forbidden fields

function forbidden(other) {
  const people = ["owner", "owner_id", "ownerId", "user_id", "userId", "person_id", "personId", "tenant_id", "tenantId", "applicant_id", "recorded_by", "signer_id", "id"];
  return {
    ...Object.fromEntries(people.map((name) => [name, other])),
    role: "owner", is_admin: true, status: "confirmed", state: "accepted", accepted: true, closed: "x", used_at: null,
    price: 1, rent: 1, monthly_rent: 1, monthlyRent: 1, months: 1, months_per_payment: 1, amount: 1,
    name: "Forbidden Name", phone: "0799 999 999", email: "forbidden@example.com", password: "forbidden-password-1",
    created_at: "2020-01-01", answered_at: "2020-01-01", expires_at: "2099-01-01", moved_out_on: "2026-12-01", start_on: "2020-01-01",
    on_public_list: true, was_listed: true, corrects: waitingPayment, tenancy_id: tenancy("04"), property_id: home(5), unit_id: unit(50),
    app_metadata: { role: "owner" }, user_metadata: { role: "owner" }, raw_user_meta_data: { role: "owner" }, email_confirm: false,
  };
}
/** Adds them to every object that is sent, also inside lists. What the form itself sends stays the same. */
function withExtras(value, extra) {
  if (Array.isArray(value)) return value.map((one) => withExtras(one, extra));
  if (typeof value !== "object" || value === null) return value;
  return { ...extra, ...Object.fromEntries(Object.entries(value).map(([name, one]) => [name, withExtras(one, extra)])) };
}

// ------------------------------------------------------------------ what the database holds

const loginColumns = "id, email, phone, role, aud, is_super_admin, raw_app_meta_data, raw_user_meta_data, email_change, phone_change, banned_until, email_confirmed_at is null as unconfirmed";
const tables = sql("select table_schema || '.' || table_name from information_schema.tables where table_schema in ('public', 'private') and table_type = 'BASE TABLE'").split("\n");
const everything = [
  ...tables.filter((table) => table !== "private.login_tries").map((table) => `select '${table}' || ' ' || to_jsonb(x)::text from ${table} x`),
  `select 'auth.users ' || to_jsonb(x)::text from (select ${loginColumns} from auth.users) x`,
  "select 'storage.objects ' || to_jsonb(x)::text from (select bucket_id, name, owner, owner_id, user_metadata from storage.objects) x",
].join(" union all ");
const snapshot = () => sql(everything).split("\n");

const known = new Set(Object.values(idOf));
/** New ids and times differ in each run. Ids of people and sample homes, and the times that we send, do not. */
const plain = (text) =>
  text
    .replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, (id) => (known.has(id) || /^(.)(\1{7}|0{7})-0000-4000-8000-/.test(id) ? id : "an-id"))
    .replace(/\d{4}-\d\d-\d\dT[\d:.]+\+00:00/g, (time) => (/^(2020-01-01|2099-01-01)/.test(time) ? time : "a-time"))
    .replace(/^(private\.\w+ )\{"id": \d+/, "$1{\"id\": 0");
function changes(before, after) {
  const count = (rows) => rows.reduce((all, row) => all.set(row, (all.get(row) ?? 0) + 1), new Map());
  const [old, now] = [count(before), count(after)];
  const added = after.filter((row) => !old.has(row)).map((row) => `+ ${plain(row)}`);
  const gone = before.filter((row) => !now.has(row)).map((row) => `- ${plain(row)}`);
  return [...added, ...gone].sort().join("\n");
}
const difference = (a, b) => {
  const [left, right] = [a.split("\n"), b.split("\n")];
  return [...left.filter((row) => !right.includes(row)).map((row) => `clean: ${row}`), ...right.filter((row) => !left.includes(row)).map((row) => `extra: ${row}`)].join(" || ").slice(0, 1500);
};

// ------------------------------------------------------------------ sending straight to the server

const manifest = JSON.parse(readFileSync(".next/server/server-reference-manifest.json", "utf8")).node;
const actions = Object.fromEntries(Object.entries(manifest).map(([id, { filename, exportedName }]) => [`${filename.replace(/^app\//, "").replace(/(\/actions)?\.ts$/, "")} ${exportedName}`, id]));
// The log in checks give Rehema another password, so this test sets the known one itself.
sql(`update auth.users set encrypted_password = extensions.crypt('${password}', extensions.gen_salt('bf', 10)) where email = 'rehema@example.com'`);
const cookies = { visitor: "" };
let address = 0;

async function act(who, name, path, values, from = `10.44.0.${++address}`) {
  const answer = await fetch(U + path, {
    method: "POST",
    redirect: "manual",
    headers: { "next-action": actions[name], accept: "text/x-component", "content-type": "text/plain;charset=UTF-8", origin: U, cookie: cookies[who], "x-real-ip": from },
    body: JSON.stringify(values),
  });
  const text = await answer.text();
  return { status: answer.status, to: answer.headers.get("x-action-redirect"), says: text.match(/^1:(.*)$/m)?.[1] ?? "", set: answer.headers.getSetCookie() };
}
async function photo(who, method, path, body) {
  const answer = await fetch(U + path, { method, headers: { cookie: cookies[who], "sec-fetch-site": "same-origin" }, body });
  return { status: answer.status, to: null, says: await answer.text() };
}
async function logIn(who) {
  const { says, set } = await act("visitor", "(login) logIn", "/log-in", [`${who}@example.com`, password]);
  if (!says.includes("role")) throw new Error(`${who} could not log in: ${says}`);
  cookies[who] = set.map((one) => one.split(";")[0]).join("; ");
}

/** Takes away the files that this test sent, also after a run that stopped halfway. */
async function clearFiles() {
  const left = sql(`select bucket_id, name from storage.objects where name like '${newId}/%' or (name like '${tenancy("04")}/%' and bucket_id = 'receipts')`).split("\n").filter(Boolean);
  if (left.length) sql(`insert into photo_folders (id, owner_id) values ('${newId}', '${idOf.owner}') on conflict do nothing`);
  for (const [bucket, path] of left.map((line) => line.split("|"))) await (bucket === "receipts" ? photo("baraka", "DELETE", `/tenant/receipts?path=${path}`) : photo("owner", "DELETE", `/owner/photos?path=${path}`));
  sql(`delete from photo_folders where id = '${newId}'`);
}

/**
 * Sends the form clean and with extras, each on fresh data. "prepare" gives the values. "wrong" are people who may not send it:
 * nothing at all may change for them. "saves" is part of the answer that shows that the clean form really worked.
 */
async function twice({ name, who, path, values, saves, wrong = [], send, quiet = false }) {
  const other = idOf[who === "owner" ? "owner2" : "owner"];
  const results = [];
  for (const extra of [null, forbidden(other)]) {
    fresh();
    const { args = [], at = path } = (await values()) ?? {};
    const sent = extra ? [...withExtras(args, extra), extra, "owner", 1] : args;
    const call = send ?? ((person, all, address) => act(person, name, at, all, address));
    const before = snapshot();
    if (extra) {
      for (const person of wrong) {
        await call(person, sent, "10.45.0.1", extra);
        const changed = changes(before, snapshot());
        ok(`${name}, sent by ${person}: nothing changes`, !changed, changed.slice(0, 900));
      }
    }
    const answer = await call(who, sent, "10.45.0.2", extra);
    await new Promise((resolve) => setTimeout(resolve, 120)); // files that go away after the answer
    results.push({ saved: changes(before, snapshot()), answer: plain(JSON.stringify([answer.status, answer.to, answer.says])) });
  }
  const [clean, dirty] = results;
  const works = clean.answer.includes(saves) && (quiet || clean.saved !== "");
  ok(`${name} (${who}): the clean form works`, works, `${clean.answer} ${clean.saved}`.slice(0, 900));
  ok(`${name} (${who}): the extra fields save nothing extra`, dirty.saved === clean.saved, difference(clean.saved, dirty.saved));
  ok(`${name} (${who}): and the answer is the same`, dirty.answer === clean.answer, `${clean.answer} / ${dirty.answer}`);
}

// ------------------------------------------------------------------ every form

const details = { id: home(3), name: "Sinza Rooms 2", type: "rooms", area: "Sinza, Dar es Salaam", mapLink: "https://maps.app.goo.gl/sample", water: "Tank", meter: "own", security: "Guard", near: ["shops"] };
const room = { id: unit(31), propertyId: home(3), name: "Room 1", rent: "150,000", months: "3", bedrooms: "1", bathrooms: "1", parking: "yes", freeFrom: "2027-01-01", listed: false };
const property = { ...details, id: newId, name: "New Rooms", rooms: [{ key: 1, name: "Room 1", rent: "150,000" }, { key: 2, name: "Room 2", rent: "160,000" }], months: "3", photos: [], bedrooms: "1", bathrooms: "1", parking: "no", freeFrom: "2027-01-01", listed: false };
const cost = { id: newId, homeId: home(3), unitId: "", type: "repairs", amount: "50,000", on: "2026-12-20", note: "Door" };
const payment = { id: newId, tenancyId: tenancy("04"), amount: "450,000", method: "Bank", reference: "BANK-1", paidOn: "2026-12-28", photo: null };
const visit = (n) => ({ token: token("v"), unitId: unit(n), day: "2026-12-31", time: "14:00" });
const application = { kind: "invite", token: token("i"), moveIn: "2027-01-15", people: "2", rent: 450000, months: 6 };
const theApplication = () => sql(`select id from applications where unit_id = '${unit(40)}'`);
/** Daudi is accepted, and these people have signed. */
async function accepted(...signers) {
  await act("owner", "owner/requests acceptApplication", "/owner/requests/applications/x", [theApplication(), unit(40)]);
  const [tenancy, contract] = sql(`select t.id, c.id from tenancies t join contracts c on c.tenancy_id = t.id where unit_id = '${unit(40)}' and tenant_id = '${idOf.daudi}'`).split("|");
  for (const who of signers) await act(who, "contract-actions signContract", "/account", [contract]);
  return { tenancy, contract };
}
const barakaLeft = () => act("owner", "owner/moved-out-actions markMovedOut", "/owner/tenants/x/moved-out", [tenancy("04"), "2026-12-28", "Rent was not paid", ""]);
const invite = () => sql(`insert into invites (unit_id, token_hash, expires_at) values ('${unit(60)}', encode(sha256('${token("i")}'), 'hex'), now() + interval '7 days')`);
const aCost = () => sql(`insert into costs (id, property_id, type, amount, spent_on) values ('${newId}', '${home(3)}', 'repairs', 1000, '2026-12-01')`);
const strangers = ["visitor", "rehema", "owner2"];

const forms = [
  { name: "(login) logIn", who: "visitor", path: "/log-in", values: () => ({ args: ["rehema@example.com", password] }), saves: "tenant", quiet: true },
  { name: "(login) logOut", who: "joyce", path: "/account", values: () => logIn("joyce"), saves: "log-in", quiet: true },
  { name: "(login) logOutHere", who: "joyce", path: "/account", values: () => logIn("joyce"), saves: "true", quiet: true },
  { name: "save-details saveDetails", who: "rehema", path: "/tenant/account", values: () => ({ args: ["Rehema New", "0700 111 222"] }), saves: "true", wrong: ["visitor"] },
  { name: "(public)/(menu)/homes/[id]/visit askVisit", who: "visitor", path: `/homes/${home(6)}/visit`, values: () => ({ args: [{ ...visit(60), name: "Guest", phone: "0700 111 333" }] }), saves: "saved", wrong: ["owner"] },
  { name: "(public)/(menu)/homes/[id]/visit askVisit", who: "rehema", path: `/homes/${home(6)}/visit`, values: () => ({ args: [visit(60)] }), saves: "saved" },
  { name: "(public)/(menu)/apply-actions sendApplication", who: "visitor", path: `/join/${token("i")}`, values: () => (invite(), { args: [{ ...application, name: "New Tenant", phone: "0700 111 444", email: "extra-fields@example.com", password: "a-long-password", terms: true }] }), saves: "sent", wrong: ["owner"] },
  { name: "(public)/(menu)/apply-actions sendApplication", who: "daudi", path: `/join/${token("i")}`, values: () => (invite(), { args: [application] }), saves: "sent", wrong: ["owner"] },
  { name: "tenant sendPayment", who: "baraka", path: "/tenant/pay", values: () => ({ args: [payment] }), saves: "true", wrong: ["visitor", "rehema", "owner", "owner2"] },
  { name: "owner/payment-actions confirmPayment", who: "owner", path: "/owner", values: () => ({ args: [waitingPayment] }), saves: "settled", wrong: strangers },
  { name: "owner/payment-actions refusePayment", who: "owner", path: `/owner/payments/${waitingPayment}/not-received`, values: () => ({ args: [waitingPayment, "The amount is wrong", "I checked"] }), saves: waitingPayment, wrong: strangers },
  { name: "owner/payment-actions correctPayment", who: "owner", path: `/owner/payments/${waitingPayment}/correct`, values: () => (sql(`update payments set status = 'confirmed' where id = '${waitingPayment}'`), { args: [newId, waitingPayment, "400,000", "Wrong amount"] }), saves: waitingPayment, wrong: strangers },
  { name: "owner saveProperty", who: "owner", path: "/owner/homes/new", values: () => ({ args: [property] }), saves: "now", wrong: ["visitor", "rehema"] },
  { name: "owner setListed", who: "owner", path: `/owner/homes/${home(6)}`, values: () => ({ args: [unit(60), false] }), saves: "true", wrong: strangers },
  { name: "owner/homes/[id]/edit saveDetails", who: "owner", path: `/owner/homes/${home(3)}/edit/details`, values: () => ({ args: [details] }), saves: "saved=details", wrong: strangers },
  { name: "owner/homes/[id]/edit savePhotos", who: "owner", path: `/owner/homes/${home(6)}/edit/photos`, values: () => ({ args: [home(6), ["/photos/goba-house.jpg"]] }), saves: "saved=photos", wrong: strangers },
  { name: "owner/homes/[id]/edit saveUnit", who: "owner", path: `/owner/homes/${home(3)}/edit/rooms/${unit(31)}`, values: () => ({ args: [{ ...room, bedrooms: "2" }] }), saves: "saved=", wrong: strangers },
  { name: "owner/homes/[id]/edit addRoom", who: "owner", path: `/owner/homes/${home(3)}/edit/rooms/new`, values: () => ({ args: [{ ...room, id: newId, name: "Room 9" }] }), saves: "saved=", wrong: strangers },
  { name: "owner/homes/[id]/edit removeRoom", who: "owner", path: `/owner/homes/${home(3)}/edit`, values: () => (sql(`insert into units (id, property_id, name, monthly_rent, months_per_payment) values ('${newId}', '${home(3)}', 'Room 9', 150000, 3)`), { args: [home(3), newId] }), saves: "saved=removed", wrong: strangers },
  { name: "owner/homes/[id]/edit deleteProperty", who: "owner", path: `/owner/homes/${home(7)}/edit`, values: () => ({ args: [home(7)] }), saves: "deleted=1", wrong: strangers },
  { name: "owner/money addCost", who: "owner", path: "/owner/money/cost", values: () => ({ args: [cost] }), saves: "saved=", wrong: strangers },
  { name: "owner/money correctCost", who: "owner", path: "/owner/money/cost", values: () => (aCost(), { args: [cost] }), saves: "saved=", wrong: strangers },
  { name: "owner/money deleteCost", who: "owner", path: "/owner/money/cost", values: () => (aCost(), { args: [newId, home(3)] }), saves: "deleted=1", wrong: strangers },
  { name: "owner/requests answerVisit", who: "owner", path: `/owner/requests/visits/${waitingVisit}`, values: () => ({ args: [waitingVisit, true] }), saves: "now=1", wrong: strangers },
  { name: "owner/requests acceptApplication", who: "owner", path: "/owner/requests/applications/x", values: () => ({ args: [theApplication(), unit(40)] }), saves: "now=1", wrong: strangers },
  { name: "owner/requests declineApplication", who: "owner", path: "/owner/requests/applications/x", values: () => ({ args: [theApplication()] }), saves: "now=1", wrong: strangers },
  { name: "contract-actions signContract", who: "owner", path: "/owner/contracts/x", values: async () => ({ args: [(await accepted()).contract] }), saves: "now=sign", wrong: [...strangers, "daudi"] },
  { name: "contract-actions signContract", who: "daudi", path: "/tenant/contract/x", values: async () => ({ args: [(await accepted("owner")).contract] }), saves: "now=sign", wrong: strangers },
  { name: "contract-actions changeContract", who: "owner", path: "/owner/contracts/x/change", values: async () => ({ args: [(await accepted("owner")).contract, { start: "2027-01-20", rent: "480,000", months: "6" }] }), saves: "now=change", wrong: [...strangers, "daudi"] },
  { name: "contract-actions cancelTenancy", who: "owner", path: "/owner/tenants/x/cancel", values: async () => ({ args: [(await accepted("owner")).tenancy, "My plans changed", false] }), saves: "now=cancel", wrong: strangers },
  { name: "contract-actions cancelTenancy", who: "daudi", path: "/tenant/cancel", values: async () => ({ args: [(await accepted("owner", "daudi")).tenancy, "My job moved", true] }), saves: "now=cancel", wrong: strangers },
  { name: "owner/moved-out-actions markMovedOut", who: "owner", path: "/owner/tenants/x/moved-out", values: () => ({ args: [tenancy("04"), "2026-12-28", "Rent was not paid", ""] }), saves: "now=out", wrong: [...strangers, "baraka"] },
  { name: "owner/moved-out-actions undoMovedOut", who: "owner", path: "/owner/tenants/x", values: async () => (await barakaLeft(), { args: [tenancy("04")] }), saves: "now=undone", wrong: [...strangers, "baraka"] },
  { name: "owner/moved-out-actions recordOldRent", who: "owner", path: "/owner/tenants/x/old-rent", values: async () => (await barakaLeft(), { args: [tenancy("04"), { id: newId, amount: "50,000", method: "M-Pesa", reference: "OLD-1", paidOn: "2026-12-29" }] }), saves: "now=old-", wrong: [...strangers, "baraka"] },
  { name: "owner/moved-out-actions stillLivingHere", who: "joseph", path: "/owner", values: () => ({ args: [tenancy("12")] }), saves: "now=still", wrong: [...strangers, "owner"] },
  { name: "tenant/stay-actions stayOrLeave", who: "asha", path: "/tenant/leave", values: () => ({ args: [tenancy("01"), "2027-02-28"] }), saves: "now=leaving", wrong: [...strangers, "owner", "baraka"] },
  { name: "tenant/stay-actions stayOrLeave", who: "asha", path: "/tenant", values: () => ({ args: [tenancy("01"), null] }), saves: "now=staying", wrong: [...strangers, "owner", "baraka"] },
  { name: "owner/requests makeInvite", who: "owner", path: `/owner/homes/${home(6)}`, values: () => ({ args: [unit(60), token("m")] }), saves: "until", wrong: strangers },
];

const picture = readFileSync("tests/sample-receipt.jpg");
const extraInAddress = (extra) => (extra ? `&${new URLSearchParams(Object.entries(extra).map(([name, value]) => [name, typeof value === "object" ? JSON.stringify(value) : String(value)]))}` : "");
const files = [
  { name: "POST owner/photos", who: "owner", values: () => {}, saves: "path", wrong: ["visitor", "rehema"], send: (who, _, __, extra) => photo(who, "POST", `/owner/photos?property=${newId}${extraInAddress(extra)}`, picture) },
  { name: "POST tenant/receipts", who: "baraka", values: () => {}, saves: "path", wrong: ["visitor", "rehema", "owner"], send: (who, _, __, extra) => photo(who, "POST", `/tenant/receipts?tenancy=${tenancy("04")}${extraInAddress(extra)}`, picture) },
];
for (const [route, who, wrong, start] of [["owner/photos", "owner", ["visitor", "rehema", "owner2"], `/owner/photos?property=${newId}`], ["tenant/receipts", "baraka", ["visitor", "rehema", "owner"], `/tenant/receipts?tenancy=${tenancy("04")}`]]) {
  let path;
  files.push({
    name: `DELETE ${route}`, who, saves: "204", wrong,
    values: async () => void (path = JSON.parse((await photo(who, "POST", start, picture)).says).path),
    send: (person, _, __, extra) => photo(person, "DELETE", `/${route}?path=${path}${extraInAddress(extra)}`),
  });
}

async function everyForm() {
  const tested = [...forms.map(({ name }) => name), "(login) sendResetLink", "(login) saveNewPassword", "choose-language chooseLanguage"];
  const missing = Object.keys(actions).filter((name) => !tested.includes(name));
  ok("every form of the app is in this test", !missing.length && Object.keys(actions).length > 25, missing);
  const writing = globSync("app/**/route.ts").filter((file) => /export (async function|const) (POST|PUT|PATCH|DELETE)/.test(readFileSync(file, "utf8")));
  ok("every address that takes a file is in this test", writing.sort().join() === "app/owner/photos/route.ts,app/tenant/receipts/route.ts", writing);
  for (const who of ["owner", "owner2", "rehema", "baraka", "daudi", "joseph", "asha"]) await logIn(who);
  await clearFiles();
  for (const form of forms) await twice(form);
  for (const file of files) {
    const { values } = file;
    await twice({ ...file, values: () => clearFiles().then(values) });
  }
  await clearFiles();

  // The language only makes a cookie on this phone. Nothing reaches the database, and only the two languages count.
  fresh();
  const calm = snapshot();
  const chosen = await act("baraka", "choose-language chooseLanguage", "/tenant/account", ["sw", "owner", forbidden(idOf.owner)]);
  const strange = [];
  for (const value of ["xx", "sw; role=owner", null, { language: "sw", role: "owner" }, ["sw"]]) strange.push(...(await act("baraka", "choose-language chooseLanguage", "/tenant/account", [value, "owner"])).set);
  ok("the language with extra fields: one cookie with the language, and nothing else changes", chosen.set.length === 1 && chosen.set[0].startsWith("language=sw;") && !changes(calm, snapshot()), [chosen.set, changes(calm, snapshot())]);
  ok("a language that we do not have is refused", !strange.length, strange);

  // A new password, with the link from the email. The role comes from the database, whatever is sent.
  fresh();
  const before = snapshot();
  const [emails, old] = [(await emailsTo("halima@example.com")).length, sql("select encrypted_password from auth.users where email = 'halima@example.com'")];
  const fresher = `new-${crypto.randomUUID()}`;
  await act("visitor", "(login) sendResetLink", "/forgot-password", ["halima@example.com", "owner", forbidden(idOf.owner)]);
  const opened = await fetch(await newestLink("halima@example.com", emails), { redirect: "manual" });
  const link = new URLSearchParams(new URL(opened.headers.get("location")).hash.slice(1));
  const changed = await act("visitor", "(login) saveNewPassword", "/new-password", [link.get("access_token"), link.get("refresh_token"), fresher, fresher, forbidden(idOf.owner), "owner"]);
  ok("a new password with extra fields: the person stays a tenant", changed.says === '{"role":"tenant"}' && !changes(before, snapshot()), `${changed.says} ${changes(before, snapshot())}`);
  sql(`update auth.users set encrypted_password = '${old}' where email = 'halima@example.com'`);
  fresh();
}

// ------------------------------------------------------------------ every table

/** The only columns that someone who is logged in may write. Whose rows, and when, is up to the database rules. A guest may write nothing. */
const mayAdd = {
  costs: "amount id note property_id spent_on type unit_id", payments: "amount corrects id method paid_on reason receipt_path reference tenancy_id",
  phone_numbers: "person_id phone", photo_folders: "id", photos: "caption id path position property_id unit_id", properties: "area electricity_meter id name near security type water",
  property_locations: "google_maps_link property_id", units: "bathrooms bedrooms free_from id monthly_rent months_per_payment name on_public_list parking property_id",
};
const mayChange = {
  costs: "amount note property_id spent_on type unit_id", payments: "reason status", phone_numbers: "phone", photos: "caption position", profiles: "name",
  properties: "area electricity_meter name near security type water", property_locations: "google_maps_link",
  units: "bathrooms bedrooms free_from monthly_rent months_per_payment name on_public_list parking",
};
/** Nobody may write these, and it is tried anyway. */
const never = { contracts: "terms", tenancies: "move_out_reason moved_out_on still_living_on", move_outs: "undone_at reason", stay_answers: "full_rent last_on paid_until sent_before" };
const allOf = (table) => mayChange[table] ?? never[table];
/** The rows of the first owner and those tenants. The others may not change any of them. */
const amina = `select id from properties where owner_id = '${idOf.owner}'`;
const theirs = {
  contracts: ["id", `select c.id from contracts c join tenancies t on t.id = tenancy_id join units u on u.id = unit_id where property_id in (${amina})`],
  costs: ["id", `select id from costs where property_id in (${amina})`],
  payments: ["id", `select id from payments where status = 'waiting'`],
  phone_numbers: ["person_id", `select id from auth.users where email in ('owner@example.com', 'baraka@example.com')`],
  photos: ["id", `select id from photos where property_id in (${amina})`],
  profiles: ["id", `select id from auth.users where email in ('owner@example.com', 'baraka@example.com')`],
  properties: ["id", amina],
  property_locations: ["property_id", amina],
  move_outs: ["id", "select gen_random_uuid()"],
  stay_answers: ["id", "select gen_random_uuid()"],
  tenancies: ["id", `select t.id from tenancies t join units u on u.id = unit_id where property_id in (${amina})`],
  units: ["id", `select id from units where property_id in (${amina})`],
};
const sample = { uuid: idOf.owner2, integer: 1, bigint: 1, boolean: true, date: "2026-12-01", "timestamp with time zone": "2020-01-01", "time without time zone": "10:00", jsonb: { x: 1 }, ARRAY: ["shops"], text: "forbidden" };

async function everyTable() {
  fresh();
  const tokens = {};
  for (const who of ["owner", "owner2", "rehema"]) tokens[who] = (await ask("visitor", "POST", "/auth/v1/token?grant_type=password", { email: `${who}@example.com`, password })).body.access_token;
  if (Object.values(tokens).some((one) => !one)) throw new Error("Someone could not log in");
  async function ask(who, method, path, body) {
    const answer = await fetch(API + path, { method, headers: { apikey: KEY, "content-type": "application/json", prefer: "return=minimal", ...(tokens[who] && { authorization: `Bearer ${tokens[who]}` }) }, body: body && JSON.stringify(body) });
    const text = await answer.text();
    return { status: answer.status, text, body: text.startsWith("{") ? JSON.parse(text) : text };
  }
  const people = ["visitor", "rehema", "owner", "owner2"];
  const before = snapshot();
  const same = (name) => {
    const changed = changes(before, snapshot());
    ok(name, !changed, changed.slice(0, 900));
  };
  /** A few at the same time, so the practice copy keeps up. */
  async function all(jobs) {
    const bad = [];
    await Promise.all([...Array(12)].map(async () => { for (let job; (job = jobs.pop()); ) { const problem = await job(); if (problem) bad.push(problem); } }));
    return bad;
  }

  const columns = sql("select table_name, column_name, data_type from information_schema.columns where table_schema = 'public' order by 1, ordinal_position").split("\n").map((line) => line.split("|"));
  const jobs = [];
  for (const [table, column, type] of columns) {
    for (const who of people) {
      const allowed = (list) => who !== "visitor" && (list[table] ?? "").split(" ").includes(column);
      const value = { [column]: sample[type] };
      const refused = async (method, path) => {
        const { status, text } = await ask(who, method, path, value);
        return status >= 400 && text.includes("permission denied") ? null : `${who} ${method} ${table}.${column}: ${status} ${text.slice(0, 120)}`;
      };
      if (!allowed(mayAdd)) jobs.push(() => refused("POST", `/rest/v1/${table}`));
      if (!allowed(mayChange)) jobs.push(() => refused("PATCH", `/rest/v1/${table}?${columns.find(([one]) => one === table)[1]}=not.is.null`));
    }
  }
  const many = jobs.length;
  const open = await all(jobs);
  ok(`${many} tries to write a forbidden column of a table are all refused`, many > 600 && !open.length, open.slice(0, 8));
  same("and the database did not change");

  const granted = (kind) => sql(`select table_name, string_agg(column_name, ' ' order by column_name) from information_schema.column_privileges where table_schema = 'public' and grantee in ('anon', 'authenticated') and privilege_type = '${kind}' group by 1`);
  for (const [kind, list] of [["INSERT", mayAdd], ["UPDATE", mayChange]]) {
    const wanted = Object.entries(list).map(([table, names]) => `${table}|${names}`).sort().join("\n");
    ok(`${kind}: the database allows exactly the columns in this test`, granted(kind).split("\n").sort().join("\n") === wanted, granted(kind));
  }

  // Columns that somebody may write, but in the rows of another person
  const type = Object.fromEntries(columns.map(([table, column, kind]) => [`${table}.${column}`, kind]));
  for (const who of ["visitor", "rehema", "owner2"]) {
    const tries = [];
    for (const [table, [key, query]] of Object.entries(theirs)) {
      const where = `/rest/v1/${table}?${key}=in.(${sql(query).split("\n").join()})`;
      for (const column of allOf(table).split(" ")) tries.push(() => ask(who, "PATCH", where, { [column]: table === "payments" && column === "status" ? "confirmed" : sample[type[`${table}.${column}`]] }).then(() => null));
      tries.push(() => ask(who, "DELETE", where).then(() => null));
    }
    const contract = sql(`select id from contracts limit 1`);
    const others = {
      units: { property_id: home(3), name: "Room 8", monthly_rent: 1000, months_per_payment: 3 }, costs: { property_id: home(3), type: "repairs", amount: 1, spent_on: "2026-12-01" },
      photos: { property_id: home(3), path: "/photos/kitchen.jpg", position: 9 }, property_locations: { property_id: home(3), google_maps_link: "https://maps.app.goo.gl/x" }, photo_folders: { id: home(3) },
      payments: { tenancy_id: tenancy("04"), amount: 1000, method: "Cash", paid_on: "2026-12-01" }, contracts: { tenancy_id: tenancy("04"), terms: {} },
      move_outs: { tenancy_id: tenancy("04"), moved_out_on: "2026-12-28", reason: "x" }, stay_answers: { tenancy_id: tenancy("01"), last_on: "2027-06-30" }, signatures: { contract_id: contract, signer_id: idOf.baraka }, phone_numbers: { person_id: idOf.baraka, phone: "0799 999 999" },
    };
    for (const [table, body] of Object.entries(others)) tries.push(() => ask(who, "POST", `/rest/v1/${table}`, body).then(({ status, text }) => (status >= 400 ? null : `${table}: ${status} ${text}`)));
    const saved = await all(tries);
    ok(`${who}: nothing can be added for another person`, !saved.length, saved);
    same(`${who}: nothing of another person can be changed or deleted`);
  }

  // The questions that the database answers. An extra field is refused, and the two that take a whole form ignore it.
  const functions = sql("select p.proname, coalesce(array_to_string(p.proargnames[1:p.pronargs], ' '), '') from pg_proc p where pronamespace = 'public'::regnamespace").split("\n").map((line) => line.split("|"));
  const taken = await all(functions.flatMap(([name, names]) => people.map((who) => async () => {
    const { status } = await ask(who, "POST", `/rest/v1/rpc/${name}`, { ...Object.fromEntries(names.split(" ").filter(Boolean).map((one) => [one, null])), status: "accepted", role: "owner" });
    return status === 404 ? null : `${who} ${name}: ${status}`;
  })));
  ok(`${functions.length} questions refuse an extra field`, functions.length > 15 && !taken.length, taken);
  same("and the database did not change after them");

  const extra = forbidden(idOf.owner2);
  const place = { name: "New Rooms", type: "rooms", area: "Sinza", google_maps_link: "https://maps.app.goo.gl/x", electricity_meter: "own", near: [] };
  const rooms = [{ name: "Room 1", bedrooms: 1, bathrooms: 1, parking: false, monthly_rent: 150000, months_per_payment: 3, free_from: "2027-01-01", on_public_list: false }];
  for (const [name, clean, body] of [
    ["add_property", { property: { ...place, id: newId }, rooms, photo_paths: [] }, "property rooms photo_paths"],
    ["edit_property", { property: { ...place, id: home(3) } }, "property"],
  ]) {
    const saved = [];
    for (const values of [clean, Object.fromEntries(body.split(" ").map((part) => [part, withExtras(clean[part], extra)]))]) {
      fresh();
      const start = snapshot();
      const { status, text } = await ask("owner", "POST", `/rest/v1/rpc/${name}`, values);
      saved.push(`${status < 300 ? "ok" : text}\n${changes(start, snapshot())}`);
    }
    ok(`${name} straight to the database: the extra fields save nothing extra`, saved[0].startsWith("ok\n+") && saved[0] === saved[1], difference(...saved));
  }

  // The account itself
  fresh();
  const start = snapshot();
  const refused = [];
  for (const [what, method, path, body] of [
    ["app_metadata", "PUT", "/auth/v1/user", { app_metadata: { role: "owner" } }],
    ["sign up", "POST", "/auth/v1/signup", { email: "forbidden@example.com", password: "a-long-password", data: { role: "owner" } }],
    ["another account", "PUT", `/auth/v1/admin/users/${idOf.owner}`, { role: "service_role", password: "a-long-password" }],
  ]) {
    const { status } = await ask("rehema", method, path, body);
    if (status < 400) refused.push(`${what}: ${status}`);
  }
  ok("nobody can give an account another role, or make one", !refused.length && !changes(start, snapshot()), [refused, changes(start, snapshot())]);
  // Supabase lets everyone write a private note on their own account. The app must never believe it.
  await ask("rehema", "PUT", "/auth/v1/user", { data: { role: "owner", owner_id: idOf.owner }, role: "service_role" });
  const note = sql("select p.role, a.role from profiles p join auth.users a using (id) where a.email = 'rehema@example.com'");
  await logIn("rehema");
  const page = await fetch(`${U}/owner`, { headers: { cookie: cookies.rehema }, redirect: "manual" });
  ok("a role that a tenant writes on the own account changes nothing", note === "tenant|authenticated" && page.status === 307 && page.headers.get("location").endsWith("/tenant"), `${note} ${page.status} ${page.headers.get("location")}`);
  sql("update auth.users set raw_user_meta_data = '{}' where email = 'rehema@example.com'");
  fresh();
}

await everyTable();
await everyForm();
await run([]);
