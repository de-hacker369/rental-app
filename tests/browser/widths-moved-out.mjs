// Moving out at every width, in light and dark: the question, the form, undo, old rent, and what the tenant and a guest read.
import { every } from "./every-width.mjs";
import { freshData, run, sql } from "./tools.mjs";

const stay = (n) => `c0000000-0000-4000-8000-0000000000${n}`;
const unit = (n) => `b0000000-0000-4000-8000-0000000000${n}`;
const as = (n, what) => `select set_config('request.jwt.claims', json_build_object('sub', p.owner_id)::text, true) from tenancies t join units u on u.id = t.unit_id join properties p on p.id = u.property_id where t.id = '${stay(n)}'; ${what};`;
const token = "staying".padEnd(43, "x");

freshData();
// Juma's contract ended yesterday, and the last rent did not come. Only a test can do this: a signed contract never changes.
sql(`begin; set local session_replication_role = replica; update tenancies set end_on = '2026-12-28' where id = '${stay("02")}';
delete from payments where id = (select id from payments where tenancy_id = '${stay("02")}' order by paid_on desc limit 1); commit`);
sql(`begin; ${as("04", `select mark_moved_out('${stay("04")}', '2026-12-28', 'Rent was not paid, and the window in the kitchen is broken')`)} commit`);
// Salma: marked, one part of old rent, and undone.
sql(`begin; ${as("12", `select mark_moved_out('${stay("12")}', '2026-12-29', 'The contract ended'); insert into payments (tenancy_id, amount, method, paid_on, recorded_by) select id, 100000, 'Cash', '2026-12-29', auth.uid() from tenancies where id = '${stay("12")}'; select undo_moved_out('${stay("12")}')`)} commit`);
const visit = (n, name, hash) => sql(`with new as (insert into viewings (unit_id, visitor_name, visitor_phone, visit_on, visit_at, status, closed, link_hash) values ('${unit(n)}', '${name}', '0700 000 077', '2027-01-08', '10:00', 'declined', 'staying', ${hash}) returning id) select id from new`);
const closed = visit("10", "Lulu", `encode(sha256('${token}'::bytea), 'hex')`);
visit("81", "Christina-Magdalena", "encode(extensions.gen_random_bytes(32), 'hex')");

const names = {
  "/owner?question": "question", [`/owner/tenants/${stay("02")}`]: "late-tenant", [`/owner/tenants/${stay("02")}/moved-out`]: "out-form", [`/owner/tenants/${stay("04")}?now=out`]: "out-owner", [`/owner/tenants/${stay("04")}/old-rent`]: "out-old-rent",
  [`/owner/tenants/${stay("05")}/moved-out`]: "out-payment-first", [`/owner/tenants/${stay("01")}/moved-out`]: "out-paid-time", [`/owner/requests/visits/${closed}`]: "out-visit-closed", [`/owner/tenants/${stay("12")}`]: "undone-owner", [`/visit/${token}`]: "out-guest",
};
const lines = [
  ["owner", ["/owner?question", `/owner/tenants/${stay("02")}`, `/owner/tenants/${stay("02")}/moved-out`, `/owner/tenants/${stay("04")}?now=out`]],
  ["owner", [`/owner/tenants/${stay("04")}/old-rent`, `/owner/tenants/${stay("05")}/moved-out`, `/owner/tenants/${stay("01")}/moved-out`, `/owner/requests/visits/${closed}`]],
  ["joseph", [`/owner/tenants/${stay("12")}`]],
  ["baraka", ["/tenant", "/tenant/my-home", "/tenant/contract"]],
  ["salma", ["/tenant", "/tenant/contract"]],
  ["visitor", [`/visit/${token}`]],
];
const who = { baraka: "left", salma: "undone" };
try {
  for (const theme of ["light", "dark"]) {
    await run(lines.map(([person, paths], i) => ({ [`${person}, ${theme}`]: (browser) => every(browser, person, paths, theme, `10.62.${i}.${theme.length}`, { "/tenant": `out-tenant-${who[person]}`, "/tenant/my-home": "out-my-home", "/tenant/contract": `out-contract-${who[person]}`, ...names }) })[`${person}, ${theme}`]));
  }
} finally {
  freshData();
}
