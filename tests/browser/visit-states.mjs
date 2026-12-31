// One request in every state, for the checks at every size and for the pictures. Practice copy only, and freshData() takes all of it away again.
import { createHash } from "node:crypto";
import { freshData, sql } from "./tools.mjs";

export const home = (number) => `a0000000-0000-4000-8000-00000000000${number}`;
const unit = (number) => `b0000000-0000-4000-8000-0000000000${number}`;
const code = (token) => createHash("sha256").update(token).digest("hex");
const id = (number) => `e0000000-0000-4000-8000-0000000001${String(number).padStart(2, "0")}`;
const token = (word) => word.padEnd(43, "0");

/** Does something as this person, with the rules of the database. */
export const as = (email, question) =>
  sql(`begin; select set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated')::text, true) from auth.users where email = '${email}@example.com'; set local role authenticated; ${question}; commit`);

/** New tenants without a home, with the password of the others. */
export function makeAccounts(names) {
  names.forEach((name, i) => {
    const key = name.toLowerCase();
    sql(`insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, confirmation_token, recovery_token, email_change_token_new, email_change)
      select gen_random_uuid(), instance_id, aud, role, '${key}@example.com', encrypted_password, now(), now(), now(), raw_app_meta_data, '{}', '', '', '', '' from auth.users where email = 'daudi@example.com';
      insert into auth.identities (id, provider_id, user_id, provider, identity_data, created_at, updated_at) select gen_random_uuid(), id::text, id, 'email', jsonb_build_object('sub', id, 'email', email), now(), now() from auth.users where email = '${key}@example.com';
      insert into profiles (id, name, role) select id, '${name} (sample)', 'tenant' from auth.users where email = '${key}@example.com' on conflict (id) do update set name = excluded.name;
      insert into phone_numbers select id, '0700 000 04${i}' from auth.users where email = '${key}@example.com' on conflict (person_id) do update set phone = excluded.phone;
      insert into private.account_places (source_id, account_id, property_id) select gen_random_uuid(), id, '${home(4)}' from auth.users where email = '${key}@example.com'`);
  });
}

/** Each came with an accepted visit, or with an invite when there is no visit day. */
export function apply(number, place, email, day, people, visitDay, room = unit(place)) {
  const [visit, invite] = visitDay ? [`'${id(number + 20)}'`, "null"] : ["null", `'${id(number + 20)}'`];
  if (visitDay) sql(`insert into viewings (id, unit_id, visitor_name, visitor_phone, visit_on, visit_at, status, link_hash) select ${visit}, '${room}', name, n.phone, '${visitDay}', '10:00', 'accepted', '${code(`from${number}`)}' from profiles p join phone_numbers n on n.person_id = p.id join auth.users u on u.id = p.id where email = '${email}@example.com'`);
  else sql(`insert into invites (id, unit_id, token_hash, expires_at, used_at) values (${invite}, '${room}', '${code(`from${number}`)}', now() + interval '7 days', now())`);
  sql(`insert into applications (id, unit_id, applicant_id, viewing_id, invite_id, move_in_on, people) select '${id(number)}', '${room}', id, ${visit}, ${invite}, '${day}', ${people} from auth.users where email = '${email}@example.com'`);
}

export function visitStates() {
  freshData();
  const visits = [
    [1, 40, "Grace", "0700 000 006", "2027-01-03", "14:00", "waiting"],
    [2, 40, "Halima", "0700 000 031", "2027-01-02", "10:00", "accepted"],
    [3, 40, "Peter", "0700 000 032", "2027-01-02", "16:00", "declined"],
    [4, 40, "Zawadi", "0700 000 033", "2026-12-28", "10:00", "waiting"],
  ];
  sql(`delete from viewings where visitor_name like 'Grace%'`);
  for (const [number, place, name, phone, day, time, status] of visits) {
    sql(`insert into viewings (id, unit_id, visitor_name, visitor_phone, visit_on, visit_at, status, link_hash) values ('${id(number)}', '${unit(place)}', '${name} (sample)', '${phone}', '${day}', '${time}', '${status}', '${code(token(`visit${number}`))}')`);
  }
  makeAccounts(["Hassan", "Lulu", "Moses", "Farida", "Omari", "Rashid"]);
  apply(21, 82, "hassan", "2027-01-04", 1, "2026-12-28"); // a room, waits
  apply(22, 60, "lulu", "2027-01-05", 2, "2026-12-27"); // gets Goba House
  apply(23, 60, "moses", "2027-01-08", 4, "2026-12-28"); // it went to someone else
  apply(24, 40, "farida", "2027-01-06", 2, "2026-12-31"); // only a no
  apply(25, 70, "omari", "2027-01-07", 2); // accepted, then cancelled
  apply(26, 40, "rashid", "2027-01-06", 5, "2026-12-30"); // the price changed after this one
  as("owner", `select accept_application('${id(22)}', '${unit(60)}'), decline_application('${id(24)}'), accept_application('${id(25)}', '${unit(70)}')`);
  as("owner", `select cancel_tenancy(id, 'The roof needs work first', false) from tenancies where application_id = '${id(25)}'`);
  sql(`alter table applications disable trigger user; update applications set monthly_rent = 480000 where id = '${id(26)}'; alter table applications enable trigger user`);
  as("owner", `select make_invite('${unit(40)}', '${token("invite")}')`);
  sql(`insert into invites (unit_id, token_hash, expires_at, used_at) select unit_id, '${code(token("used"))}', expires_at, now() from invites where token_hash = '${code(token("invite"))}'`);

  sql(`delete from phone_numbers where person_id = (select id from auth.users where email = 'pendo@example.com')`);

  const visit = (number) => `/visit/${token(`visit${number}`)}`;
  const daudi = sql(`select id from applications where unit_id = '${unit(40)}' and applicant_id = (select id from auth.users where email = 'daudi@example.com')`);
  const request = (number) => `/owner/requests/visits/${id(number)}`;
  const application = (one) => `/owner/requests/applications/${typeof one === "number" ? id(one) : one}`;
  return {
    /** What the phone of a guest remembers. */
    remembered: JSON.stringify([{ token: token("visit1"), home: "Tegeta House", day: "2027-01-03" }]),
    guest: {
      ask: `/homes/${home(4)}/visit`, "ask-room": `/homes/${home(8)}/visit`, waiting: visit(1), accepted: visit(2), declined: visit(3), again: `${visit(3)}/again`, apply: `${visit(2)}/apply`,
      unknown: `/visit/${token("nothing")}`, invite: `/join/${token("invite")}`, used: `/join/${token("used")}`,
    },
    /** The same forms for someone who is logged in, and for someone whose account has no phone number. */
    signedIn: { "ask-account": `/homes/${home(8)}/visit`, "apply-account": `${visit(2)}/apply`, "invite-account": `/join/${token("invite")}` },
    noPhone: { "ask-no-phone": `/homes/${home(4)}/visit`, "apply-no-phone": `${visit(2)}/apply` },
    tenants: { applied: "daudi", someone: "moses", no: "farida", first: "lulu", cancelled: "omari" },
    owner: {
      requests: "/owner/requests", "request-visit": request(1), "request-visit-done": request(2), "request-visit-no": request(3), "request-visit-late": request(4), "request-application": application(daudi),
      "request-price": application(26), "request-application-done": application(22), "request-taken": application(23), "request-no": application(24), "request-cancelled": application(25), empty: `/owner/homes/${home(4)}`,
    },
    joseph: { "requests-few": "/owner/requests", "request-room": application(21) },
  };
}

/** One home in every step of signing. The house is only for this check. */
export function signStates() {
  freshData();
  const place = "a0000000-0000-4000-8000-000000000020";
  const room = (number) => `b0000000-0000-4000-8000-00000000020${number}`;
  sql(`insert into properties (id, owner_id, name, type, area) select '${place}', id, 'Msasani Rooms', 'rooms', 'Msasani, Dar es Salaam' from auth.users where email = 'owner@example.com';
    insert into units (id, property_id, name, monthly_rent, months_per_payment, on_public_list) select ('b0000000-0000-4000-8000-00000000020' || n)::uuid, '${place}', 'Room ' || n, 200000, 3, true from generate_series(1, 9) n`);
  const people = ["Hassan", "Lulu", "Moses", "Farida", "Omari", "Rashid", "Salome", "Ibrahim"];
  makeAccounts(people);
  const tenancy = (number) => sql(`select id from tenancies where application_id = '${id(number)}'`);
  const contract = (number, version) => sql(`select id from contracts where tenancy_id = '${tenancy(number)}' and version = ${version}`);
  const sign = (who, number, version = 1) => as(who, `select sign_contract('${contract(number, version)}')`);
  people.forEach((name, i) => {
    const number = 50 + i;
    apply(number, 0, name.toLowerCase(), "2027-01-15", 2, null, room(i + 1));
    as("owner", `select accept_application('${id(number)}', '${room(i + 1)}')`);
    if (i) sign("owner", number); // Hassan waits for the owner
  });
  const change = (number, day, rent) => as("owner", `select change_contract('${contract(number, 1)}', '${day}', ${rent}, 6)`);
  change(52, "2027-01-20", 180000); // Moses: the owner did not sign the new one yet
  change(53, "2027-01-20", 180000);
  sign("owner", 53, 2); // Farida sees what is different
  sql(`set session_replication_role = replica; update tenancies set start_on = '2026-12-20', end_on = '2027-12-19' where id = '${tenancy(54)}'`); // Omari: too late
  sign("rashid", 55);
  sign("salome", 56);
  as("salome", `select cancel_tenancy('${tenancy(56)}', 'My job moved to Dodoma', true)`);
  change(57, "2027-01-20", 180000); // Ibrahim: the owner cancels a new one that nobody signed
  as("owner", `select cancel_tenancy('${tenancy(57)}', 'The roof needs work first', false)`);

  const request = (number) => `/owner/requests/applications/${id(number)}`;
  const paper = (number, version) => contract(number, version);
  return {
    owner: {
      "sign-first": request(50), "sign-now-tenant": request(51), "sign-again": request(52), "sign-late": request(54), "sign-both": request(55), "sign-tenant-cancelled": request(56), "sign-owner-cancelled": request(57),
      "sign-read": `/owner/contracts/${paper(50, 1)}`, "sign-read-tenant": `/owner/contracts/${paper(53, 2)}`, "sign-old": `/owner/contracts/${paper(53, 1)}`, "sign-read-late": `/owner/contracts/${paper(54, 1)}`, "sign-read-cancelled": `/owner/contracts/${paper(56, 1)}`,
      "sign-change": `/owner/contracts/${paper(51, 1)}/change`, "sign-change-late": `/owner/contracts/${paper(54, 1)}/change`, "sign-cancel": `/owner/tenants/${tenancy(50)}/cancel`, "sign-cancel-signed": `/owner/tenants/${tenancy(55)}/cancel`,
      "sign-contracts": "/owner/contracts", "sign-home": `/owner/homes/${place}`, "sign-homes": "/owner/homes", "sign-dashboard": "/owner", "sign-requests": "/owner/requests", "sign-rent": "/owner/rent", "sign-edit": `/owner/homes/${place}/edit`, "sign-edit-room": `/owner/homes/${place}/edit/rooms/${room(1)}`,
    },
    tenants: {
      hassan: { "my-waits": "/tenant", "my-contract-waits": "/tenant/contract", "my-no-thanks": "/tenant/cancel" },
      lulu: { "my-sign": "/tenant", "my-contract-sign": `/tenant/contract/${paper(51, 1)}` },
      moses: { "my-changing": "/tenant", "my-contract-old": `/tenant/contract/${paper(52, 1)}`, "my-contract-changing": "/tenant/contract" },
      farida: { "my-changed": "/tenant", "my-contract-changed": `/tenant/contract/${paper(53, 2)}` },
      omari: { "my-late": "/tenant", "my-contract-late": "/tenant/contract" },
      rashid: { "my-signed": "/tenant", "my-contract-signed": "/tenant/contract", "my-cancel": "/tenant/cancel", "my-pay-first": "/tenant/pay" },
      salome: { "my-cancelled": "/tenant" },
      ibrahim: { "my-owner-cancelled": "/tenant" },
    },
  };
}
