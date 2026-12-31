// Practice copy only: gives Zawadi homes with 0, 1 or 50 tenants, and takes them away again. Never use it on the real project.
import { sql } from "./tools.mjs";

const mine = "(select id from auth.users where email = 'zawadi@example.com')";
const like = "id::text like 'eeee%'";
const quiet = (words) => sql(`set session_replication_role = replica; ${words}; set session_replication_role = origin`);

export function takeAway() {
  quiet(`delete from payments where tenancy_id::text like 'eeee%'; delete from costs where property_id::text like 'eeee%'; delete from tenancies where ${like}; delete from units where ${like};
    delete from properties where ${like}; delete from profiles where ${like}; update profiles set role = 'tenant', name = 'Zawadi (sample)' where id = ${mine}`);
}

const homes = [
  ["Sinza Rooms", "rooms", 8, 150000], ["Ubungo Rooms", "rooms", 12, 150000], ["Mabibo Rooms", "rooms", 10, 120000], ["Kinondoni Flats", "apartment", 6, 300000], ["Mikocheni Flats", "apartment", 6, 350000], ["Tabata Rooms", "rooms", 5, 200000],
  ...["Mbezi House", "Kigamboni House", "Tegeta House", "Kawe House", "Goba House", "Bunju House"].map((name) => [name, "house", 1, 500000]),
];
const people = "Asha Baraka Halima Hamisi Peter Lulu Mariam Saidi Upendo Frank Zuhura Juma Neema Daudi Grace Joseph Amani Salma Musa Fatma Elia Rose Omari Tatu Yusuf Mwajuma Isaya Subira Hassan Eva Rashidi Pendo Samson Nuru Kelvin Aisha Gerald Zainab Victor Leila Edwin Khadija Moses Farida Denis Halfani Stella Jafari Winnie Abeli".split(" ");
/** Which tenant, by number, pays late (and since when) or has a payment waiting. */
const late = { 1: "2026-06-01", 11: "2026-06-08", 16: "2026-06-13", 32: "2026-06-17", 26: "2026-06-24", 42: "2026-06-27" };
const waiting = [2, 8, 21, 34];
/** Three rooms stay empty. */
const empty = [18, 29, 51];

const id = (kind, number) => `eeee${kind}000-0000-4000-8000-${String(number).padStart(12, "0")}`;

/** "many" is 0, 1 or 50. */
export function giveTenants(many) {
  takeAway();
  const lines = [`update profiles set role = 'owner' where id = ${mine}`];
  let unit = 0;
  let person = 0;
  for (const [h, [name, type, rooms, rent]] of homes.entries()) {
    if (person >= many) break;
    lines.push(`insert into properties (id, owner_id, name, type, area, created_at) values ('${id(1, h)}', ${mine}, '${name}', '${type}', 'Dar es Salaam', '2026-01-01')`);
    for (let room = 1; room <= (many === 1 ? 1 : rooms); room++) {
      const place = rooms === 1 ? "Whole house" : `${type === "rooms" ? "Room" : "Flat"} ${room}`;
      lines.push(`insert into units (id, property_id, name, monthly_rent, months_per_payment, created_at) values ('${id(2, unit)}', '${id(1, h)}', '${place}', ${rent}, 3, '2026-01-01')`);
      if (!empty.includes(unit) && person < many) {
        const start = late[person] ?? "2026-04-01";
        const months = late[person] ? 6 : waiting.includes(person) ? 9 : 12;
        lines.push(
          `insert into profiles (id, name, role) values ('${id(3, person)}', '${people[person]}', 'tenant')`,
          `insert into tenancies (id, unit_id, tenant_id, home_name, unit_name, start_on, end_on, monthly_rent, months_per_payment, signed_at) values ('${id(4, person)}', '${id(2, unit)}', '${id(3, person)}', '${name}', '${place}', '${start}', ('${start}'::date + interval '1 year' - interval '1 day')::date, ${rent}, 3, now())`,
          `insert into payments (tenancy_id, amount, method, reference, paid_on, status, recorded_by) values ('${id(4, person)}', ${rent * months}, 'M-Pesa', 'OLD-${person}', '${start}', 'confirmed', '${id(3, person)}')`,
        );
        if (many > 1 && waiting.includes(person))
          lines.push(`insert into payments (id, tenancy_id, amount, method, reference, paid_on, status, recorded_by) values ('${id(5, person)}', '${id(4, person)}', ${rent * 3}, 'M-Pesa', 'NEW-${person}', '2026-12-28', 'waiting', '${id(3, person)}')`);
        person++;
      }
      unit++;
    }
  }
  quiet(lines.join(";\n"));
}
