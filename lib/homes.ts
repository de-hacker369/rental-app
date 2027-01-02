import "server-only";
import { cache } from "react";
import { askIfMovedOut, newestNumber } from "./moved-out";
import { photoUrl } from "./photo-url";
import type { NearThing } from "./property";
import { calendarMonths, collectedIn, rentDetails, rentGroup, type Payment, type RentDetails, type RentGroup } from "./rent";
import { signState, type SignRow, type SignState } from "./signing";
import { supabaseForVisitor } from "./supabase";
import { dayAdded } from "./clock";
import { leavingOf, stayOf, staysAfter, type AnswerRow, type Stay } from "./staying";
import { today } from "./today";
import { english, type Words } from "./speak";
import { roomName } from "./visits";

type PaymentRow = {
  id: string;
  amount: number;
  method: string;
  reference: string | null;
  paid_on: string;
  receipt_path: string | null;
  status: Payment["status"];
  corrects: string | null;
};
type TenancyRow = SignRow & {
  id: string;
  application_id: string | null;
  end_on: string;
  monthly_rent: number;
  months_per_payment: number;
  moved_out_on: string | null;
  still_living_on: string | null;
  tenant_id: string;
  tenant: { name: string } | null;
  payments: PaymentRow[];
  stay_answers: AnswerRow[];
  move_outs: { number: number }[];
};
type UnitRow = {
  id: string;
  name: string;
  bedrooms: number;
  bathrooms: number;
  parking: boolean;
  monthly_rent: number;
  months_per_payment: number;
  free_from: string | null;
  on_public_list: boolean;
  created_at: string;
  tenancies: TenancyRow[];
  viewings: { id: string; visitor_name: string; visit_on: string; status: string }[];
  applications: { id: string; move_in_on: string; status: string; applicant: { name: string } | null }[];
};
type PropertyRow = {
  id: string;
  name: string;
  type: "house" | "apartment" | "rooms";
  created_at: string;
  area: string;
  water: string | null;
  electricity_meter: "own" | "shared" | null;
  security: string | null;
  near: NearThing[];
  property_locations: { google_maps_link: string } | null;
  photos: { path: string; position: number }[];
  units: UnitRow[];
};

const columns = `id, name, type, created_at, area, water, electricity_meter, security, near,
  property_locations (google_maps_link), photos (path, position),
  units (id, name, bedrooms, bathrooms, parking, monthly_rent, months_per_payment, free_from, on_public_list, created_at,
    tenancies (id, application_id, signed_at, contract_version, contracts (version, signatures (signer_id)), start_on, end_on, monthly_rent, months_per_payment, moved_out_on, still_living_on, tenant_id, tenant:profiles (name),
      payments (id, amount, method, reference, paid_on, receipt_path, status, corrects), stay_answers (number, last_on, paid_until, full_rent, after_move_out, answered_at, sent_before), move_outs (number)),
    viewings (id, visitor_name, visit_on, status),
    applications (id, move_in_on, status, applicant:profiles (name)))`;

export type Tenant = {
  id: string;
  /** The account, for the phone number. */
  personId: string;
  name: string;
  rent: number;
  movedOut: boolean;
  group: RentGroup;
  /** The last day in the contract. The rent goes on until the owner marks "Moved out". */
  contractEnds: string;
  /** The payment to check first. */
  waitingId: string | null;
  monthsPerPayment: number;
  /** Staying or leaving. */
  stay: Stay;
  /** Why the dashboard asks if this person moved out: the contract and the paid time have both ended, or the last day that they chose has passed. */
  askIfMovedOut: "ended" | "last day" | null;
  /** This calendar month and the five after it. */
  calendar: ReturnType<typeof calendarMonths>;
} & RentDetails;
/** Someone who was accepted, but not both have signed. It counts nowhere as rented and nowhere as empty. */
export type Coming = { id: string; name: string; start: string; state: SignState; href: string };
export type Unit = Omit<UnitRow, "tenancies" | "viewings" | "applications" | "monthly_rent" | "created_at"> & {
  /** Only for a room that was added later than its home. */
  addedOn: string | null;
  /** What the tenant pays now, or the price when it is empty. */
  rent: number;
  tenant: Tenant | null;
  coming: Coming | null;
  /** People who left and still owe rent. */
  past: Tenant[];
  viewings: { id: string; name: string; visitOn: string }[];
  applications: { id: string; name: string; moveInOn: string }[];
};
export type Waiting = { id: string; tenant: string; amount: number; method: string; reference: string | null; hasPhoto: boolean; stays: string | null };
export type Home = Omit<PropertyRow, "units" | "photos" | "property_locations" | "created_at"> & {
  mapLink: string | null;
  photos: string[];
  units: Unit[];
  waiting: Waiting[];
  collectedThisMonth: number;
};

function toPayments(rows: PaymentRow[]): Payment[] {
  return rows.map(({ id, amount, status, corrects, paid_on }) => ({ id, amount, status, corrects: corrects ?? undefined, paidOn: paid_on }));
}

function toTenant(row: TenancyRow, now: string): Tenant {
  const terms = { start: row.start_on, rent: row.monthly_rent, monthsPerPayment: row.months_per_payment, movedOutOn: row.moved_out_on ?? undefined };
  const payments = toPayments(row.payments);
  const stay = stayOf(terms, row.stay_answers, newestNumber(row.move_outs), payments, now);
  const counts = { ...terms, leaving: leavingOf(stay) };
  const details = rentDetails(counts, payments, now);
  const waiting = row.payments.filter(({ status }) => status === "waiting").sort((a, b) => a.paid_on.localeCompare(b.paid_on));
  return {
    id: row.id,
    personId: row.tenant_id,
    name: row.tenant?.name ?? "Tenant",
    rent: row.monthly_rent,
    movedOut: row.moved_out_on !== null,
    group: rentGroup(details),
    contractEnds: row.end_on,
    waitingId: waiting[0]?.id ?? null,
    monthsPerPayment: row.months_per_payment,
    stay,
    askIfMovedOut:
      row.moved_out_on || waiting.length ? null
      : stay.on ? (stay.over ? "last day" : null)
      : askIfMovedOut({ signed: row.signed_at !== null, end: row.end_on, paidUntil: details.realUntil, waiting: false, stillLivingOn: row.still_living_on }, now) ? "ended" : null,
    calendar: calendarMonths(counts, payments, now, 6),
    ...details,
  };
}

function toUnit({ tenancies, viewings, applications, monthly_rent, created_at, ...unit }: UnitRow, homeCreatedAt: string, now: string): Unit {
  // Not a move-in that was cancelled: it "ended" the day before it started.
  const real = tenancies.filter(({ start_on, moved_out_on }) => !moved_out_on || moved_out_on >= start_on);
  const people = real.filter(({ signed_at }) => signed_at).map((row) => toTenant(row, now));
  const coming = real.find(({ signed_at }) => !signed_at);
  const tenant = people.find((person) => !person.movedOut) ?? null;
  return {
    ...unit,
    addedOn: created_at === homeCreatedAt ? null : dayAdded(created_at, now),
    rent: tenant?.rent ?? monthly_rent,
    tenant,
    coming: coming
      ? {
          id: coming.id,
          name: coming.tenant?.name ?? "Tenant",
          start: coming.start_on,
          state: signState(coming, now),
          href: coming.application_id ? `/owner/requests/applications/${coming.application_id}` : "/owner/contracts",
        }
      : null,
    past: people.filter((person) => person.movedOut && person.owed > 0),
    viewings: viewings
      .filter(({ status }) => status === "waiting")
      .sort((a, b) => a.visit_on.localeCompare(b.visit_on))
      .map(({ id, visitor_name, visit_on }) => ({ id, name: visitor_name, visitOn: visit_on })),
    applications: applications
      .filter(({ status }) => status === "waiting")
      .map(({ id, applicant, move_in_on }) => ({ id, name: applicant?.name ?? "Someone", moveInOn: move_in_on })),
  };
}

function toHome({ units, photos, property_locations, created_at, ...property }: PropertyRow, now: string): Home {
  const tenancies = units.flatMap((unit) => unit.tenancies);
  return {
    ...property,
    mapLink: property_locations?.google_maps_link ?? null,
    photos: photos.sort((a, b) => a.position - b.position).map(({ path }) => photoUrl(path)),
    units: units.map((unit) => toUnit(unit, created_at, now)).sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true })),
    waiting: tenancies.flatMap((row) =>
      row.payments
        .filter(({ status }) => status === "waiting")
        .map(({ id, amount, method, reference, receipt_path }) => ({ id, tenant: row.tenant?.name ?? "Tenant", amount, method, reference, hasPhoto: receipt_path !== null, stays: staysAfter(toTenant(row, now).stay) })),
    ),
    collectedThisMonth: tenancies.reduce((total, { payments }) => total + collectedIn(now.slice(0, 7), toPayments(payments)), 0),
  };
}

/** The homes of one owner. The database gives only what this person may read, and "owner_id" also leaves out other owners' listed homes. */
export const getHomes = cache(async (ownerId: string, propertyId?: string): Promise<Home[]> => {
  const supabase = await supabaseForVisitor();
  let query = supabase.from("properties").select(columns).eq("owner_id", ownerId).order("name");
  if (propertyId) query = query.eq("id", propertyId);
  const [{ data, error }, now] = await Promise.all([query.returns<PropertyRow[]>(), today()]);
  if (error) throw new Error(`Could not read the homes (${error.code})`);
  return data.map((row) => toHome(row, now));
});

/** The figures on the dashboard. */
export function totals(homes: Home[]) {
  const units = homes.flatMap((home) => home.units);
  const people = units.flatMap(({ tenant, past }) => (tenant ? [tenant, ...past] : past));
  const add = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0);
  return {
    collected: add(homes.map((home) => home.collectedThisMonth)),
    owed: add(people.map((person) => person.owed)),
    toConfirm: add(homes.flatMap((home) => home.waiting.map(({ amount }) => amount))),
    units: units.length,
    rented: units.filter((unit) => unit.tenant).length,
    waiting: units.filter((unit) => unit.coming).length,
  };
}

export type RentRow = Tenant & { homeId: string; homeName: string; place: string };

/** The Rent list: who is late longest first, then to confirm, then paid (who runs out first), then who moves in later. */
export function rentRows(homes: Home[], words: Words = english): Record<RentGroup, RentRow[]> {
  const rows = homes.flatMap((home) =>
    home.units.flatMap(({ name, tenant, past }) =>
      [...(tenant ? [tenant] : []), ...past].map((person) => ({
        ...person,
        homeId: home.id,
        homeName: home.name,
        place: home.type === "rooms" || home.units.length > 1 ? `${home.name}, ${roomName(name, words)}` : home.name,
      })),
    ),
  );
  const pick = (group: RentGroup) => rows.filter((row) => row.group === group);
  const byName = (a: RentRow, b: RentRow) => a.name.localeCompare(b.name, "en");
  return {
    owes: pick("owes").sort((a, b) => b.daysLate - a.daysLate || b.owed - a.owed || byName(a, b)),
    confirm: pick("confirm").sort((a, b) => b.toConfirm - a.toConfirm || byName(a, b)),
    // Who runs out first is at the top.
    paid: pick("paid").sort((a, b) => (a.paidUntil ?? "").localeCompare(b.paidUntil ?? "") || byName(a, b)),
    soon: pick("soon").sort((a, b) => (a.movesIn ?? "").localeCompare(b.movesIn ?? "") || byName(a, b)),
  };
}
