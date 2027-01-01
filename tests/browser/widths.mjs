// Every page at every width Belmont asked for, in light and dark. Add each new page to the list.
// The pages of visits and applications are in widths-visits.mjs, because they need their own data.
import { every } from "./every-width.mjs";
import { run, sql } from "./tools.mjs";

const home = (number) => `a0000000-0000-4000-8000-00000000000${number}`;
const rehema = "c0000000-0000-4000-8000-000000000005";
const waiting = "/owner/payments/d0000000-0000-4000-8000-000000000001";
const confirmed = sql(`select id from payments where tenancy_id = '${rehema}' and status = 'confirmed' limit 1`);
// Neema, because the log in checks change Rehema's password at the same time.
const neemas = sql("select p.id from payments p join tenancies t on t.id = p.tenancy_id join auth.users u on u.id = t.tenant_id where u.email = 'neema@example.com' and p.status = 'confirmed' and p.corrects is null order by p.paid_on desc limit 1");
const cost = sql("select id from costs where note = 'New door and lock'");
const edit = (number) => `/owner/homes/${home(number)}/edit`;
const [empty, rented] = ["b0000000-0000-4000-8000-000000000040", "b0000000-0000-4000-8000-000000000032"];
const contract = (who) => sql(`select c.id from contracts c join tenancies t on t.id = c.tenancy_id join auth.users u on u.id = t.tenant_id where u.email = '${who}@example.com'`);
const [rehemas, barakas] = [contract("rehema"), contract("baraka")];
const names = {
  [`/owner/contracts/${rehemas}`]: "contract-owner", [`/tenant/contract/${barakas}`]: "contract-tenant", "/tenant/contract": "contract-mine",
  [edit(3)]: "edit-rooms", [edit(4)]: "edit-house", [`${edit(3)}/details`]: "edit-details", [`${edit(4)}/photos`]: "edit-photos",
  [`${edit(3)}/rooms/new`]: "edit-room-new", [`${edit(3)}/rooms/${rented}`]: "edit-room-rented", [`${edit(4)}/rooms/${empty}`]: "edit-room-empty",
  "/owner/money?months=12": "money-12", [`/owner/money/${home(3)}`]: "costs", [`/owner/money/${home(1)}?months=12`]: "costs-12", [`/owner/money/cost?home=${home(3)}`]: "cost-new", [`/owner/money/cost/${cost}`]: "cost-edit",
  [`/owner/homes/${home(1)}`]: "home-mbezi", [`/owner/homes/${home(3)}`]: "home-rooms", [`/owner/homes/${home(4)}`]: "home-empty",
  "/homes?area=Sinza": "homes-none", "/homes?filters=1": "homes-filters", [`/homes/${home(4)}`]: "guest-house", [`/homes/${home(8)}`]: "guest-rooms", [`/homes/${home(1)}`]: "guest-not-free", [`/homes/${home(4)}/photos?at=2`]: "guest-photos",
  [waiting]: "payment-waiting", [`${waiting}/not-received`]: "not-received", [`/owner/payments/${confirmed}`]: "payment-confirmed",
  [`/owner/payments/${confirmed}/correct`]: "correct", [`/owner/payments/${confirmed}/settled`]: "settled",
  [`/owner/tenants/${rehema}`]: "tenant-payments", [`/tenant/payments/${neemas}`]: "receipt",
};
/** Who looks at which pages. Each line has its own browser window, so they go at the same time. */
const pages = [
  ["visitor", ["/", "/where", "/homes", "/homes?area=Sinza", "/homes?filters=1"]],
  ["visitor", [`/homes/${home(4)}`, `/homes/${home(8)}`, `/homes/${home(1)}`, `/homes/${home(4)}/photos?at=2`]],
  ["visitor", ["/pieces", "/pieces?view=visitor", "/log-in", "/forgot-password", "/new-password", "/account", "/account/help", "/privacy", "/terms", "/not-a-page"]],
  ["owner", ["/owner", "/homes", "/owner/homes", `/owner/homes/${home(3)}`, `/owner/homes/${home(4)}`, `/owner/homes/${home(1)}`, "/owner/homes/new", "/owner/homes/new?step=2", "/owner/rent", "/owner/contracts", `/owner/contracts/${rehemas}`, "/owner/account", "/owner/account/details", "/owner/account/help"]],
  ["owner", [waiting, `${waiting}/not-received`, `/owner/payments/${confirmed}`, `/owner/payments/${confirmed}/correct`, `/owner/payments/${confirmed}/settled`, `/owner/tenants/${rehema}`]],
  ["owner", ["/owner/money", "/owner/money?months=12", `/owner/money/${home(3)}`, `/owner/money/${home(1)}?months=12`, `/owner/money/cost?home=${home(3)}`, `/owner/money/cost/${cost}`]],
  ["owner", [edit(3), edit(4), `${edit(3)}/details`, `${edit(4)}/photos`, `${edit(3)}/rooms/new`, `${edit(3)}/rooms/${rented}`, `${edit(4)}/rooms/${empty}`]],
  ["baraka", ["/tenant", "/tenant/my-home", "/tenant/pay", "/tenant/contract", `/tenant/contract/${barakas}`, "/homes", "/tenant/account", "/tenant/account/details", "/tenant/account/help"]],
  ["juma", ["/tenant", "/tenant/my-home"]],
  ["joyce", ["/tenant", "/tenant/my-home", "/tenant/contract"]],
  ["neema", ["/tenant?paid", `/tenant?saved=${neemas}`, `/tenant/payments/${neemas}`]],
];

await run(
  pages.flatMap(([who, paths], i) => ["light", "dark"].map((theme, j) => ({ [`${who}, ${theme}`]: (browser) => every(browser, who, paths, theme, `10.6.${i}.${j}`, names) })[`${who}, ${theme}`])),
);
