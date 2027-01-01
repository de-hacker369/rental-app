import "server-only";
import type { Home } from "./homes";
import { getPhone } from "./person";
import type { SignRow } from "./signing";
import { supabaseForVisitor } from "./supabase";
import type { HomeFacts } from "./visits";

// Visits and applications for one owner. The database gives only what belongs to this owner's homes.

type Status = "waiting" | "accepted" | "declined";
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
  tenancies: { moved_out_on: string | null }[];
};
type Place = UnitRow & { property: { id: string; name: string; type: HomeFacts["type"]; area: string; photos: { path: string; position: number }[]; units: UnitRow[] } };
export type VisitRow = { id: string; visitor_name: string; visitor_phone: string; visit_on: string; visit_at: string; status: Status; closed: "taken" | "staying" | null; created_at: string; unit: Place };
export type ApplicationRow = {
  id: string;
  applicant_id: string;
  move_in_on: string;
  people: number;
  status: Status;
  closed: "taken" | "other home" | "staying" | null;
  monthly_rent: number;
  months_per_payment: number;
  created_at: string;
  applicant: { name: string } | null;
  visit: { visit_on: string } | null;
  /** One, after a yes. */
  tenancy: (Omit<SignRow, "contracts"> & {
    id: string;
    contracts: (SignRow["contracts"][number] & { id: string })[];
    monthly_rent: number;
    months_per_payment: number;
    moved_out_on: string | null;
    move_out_reason: string | null;
    cancelled_at: string | null;
    cancelled_by: "owner" | "tenant" | null;
    unit: { name: string } | null; payments: { status: string }[];
  }) | null;
  unit: Place;
};

const unit = "id, name, bedrooms, bathrooms, parking, monthly_rent, months_per_payment, free_from, on_public_list, tenancies (moved_out_on)";
const place = `unit:units (${unit}, property:properties (id, name, type, area, photos (path, position), units (${unit})))`;
const visitColumns = `id, visitor_name, visitor_phone, visit_on, visit_at, status, closed, created_at, ${place}`;
const applicationColumns = `id, applicant_id, move_in_on, people, status, closed, monthly_rent, months_per_payment, created_at, applicant:profiles (name), visit:viewings (visit_on),
  tenancy:tenancies (id, start_on, monthly_rent, months_per_payment, moved_out_on, move_out_reason, cancelled_at, cancelled_by, signed_at, contract_version, contracts (id, version, signatures (signer_id)), unit:units (name), payments (status)), ${place}`;

function check<Data>({ data, error }: { data: Data; error: { code: string } | null }) {
  if (error) throw new Error(`Could not read the requests (${error.code})`);
  return data as NonNullable<Data>;
}

export async function getRequests() {
  const supabase = await supabaseForVisitor();
  const [visits, applications] = await Promise.all([
    supabase.from("viewings").select(visitColumns).order("visit_on").order("visit_at").returns<VisitRow[]>(),
    supabase.from("applications").select(applicationColumns).order("created_at").returns<ApplicationRow[]>(),
  ]);
  return { visits: check(visits), applications: check(applications) };
}

/** Null when it does not exist or belongs to another owner. */
export async function getVisit(id: string) {
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase.from("viewings").select(visitColumns).eq("id", id).maybeSingle<VisitRow>();
  return check({ data: [data], error })[0];
}

export async function getApplication(id: string) {
  const supabase = await supabaseForVisitor();
  const [found, rooms] = await Promise.all([
    supabase.from("applications").select(applicationColumns).eq("id", id).maybeSingle<ApplicationRow>(),
    supabase.rpc("rooms_for_application", { p_application: id }).overrideTypes<{ id: string; name: string; in_time: boolean }[], { merge: false }>(),
  ]);
  const [application] = check({ data: [found.data], error: found.error });
  if (!application) return null;
  return { application, rooms: check(rooms) as { id: string; name: string; in_time: boolean }[], phone: await getPhone(application.applicant_id) };
}

/** Who was sent away because a tenant of this home stays. The owner tells them. */
export async function getSentAway(homeId: string) {
  const { visits, applications } = await getRequests();
  const here = ({ closed, unit }: VisitRow | ApplicationRow) => closed === "staying" && unit.property.id === homeId;
  return [
    ...visits.filter(here).map(({ id, visitor_name }) => ({ id, name: visitor_name, href: `/owner/requests/visits/${id}` })),
    ...applications.filter(here).map(({ id, applicant }) => ({ id, name: applicant?.name ?? "Someone", href: `/owner/requests/applications/${id}` })),
  ];
}

const isEmpty = ({ tenancies }: UnitRow) => tenancies.every(({ moved_out_on }) => moved_out_on);

/** The rooms whose tenant leaves, and who that is. A visit and an application can already come for them. */
export const leavingFrom = (home: Home | undefined) =>
  (home?.units ?? []).flatMap(({ id, tenant }) => (tenant?.stay.on && !tenant.movedOut ? [{ unitId: id, tenant, on: tenant.stay.on }] : []));

/** What can still be said about this home: it is free on the public list, it is free but hidden, or all of its rooms went to someone. */
export function homeNow(asked: Place, leaving: string[] = []): "listed" | "hidden" | "rented" {
  const same = alike(asked);
  const empty = same.filter((one) => isEmpty(one) || leaving.includes(one.id));
  return empty.some(({ on_public_list }) => on_public_list) ? "listed" : empty.length ? "hidden" : "rented";
}

/** The rooms in this home that are the same as the one that was asked for. */
const alike = (asked: Place) =>
  asked.property.units.filter(
    (one) =>
      one.id === asked.id ||
      (one.monthly_rent === asked.monthly_rent && one.months_per_payment === asked.months_per_payment && one.bedrooms === asked.bedrooms && one.bathrooms === asked.bathrooms && one.parking === asked.parking),
  );
/** Who still lives there, when no such room is empty yet. Null when one is empty, or nobody leaves. */
export const askFirst = (asked: Place, leaving: ReturnType<typeof leavingFrom>) => {
  const same = alike(asked);
  if (same.some(isEmpty)) return null;
  return leaving.find(({ unitId }) => unitId === asked.id) ?? leaving.find(({ unitId }) => same.some(({ id }) => id === unitId)) ?? null;
};

/** For the box with the home. */
export const boxOf = ({ property, bedrooms, bathrooms, parking }: Place) => ({
  name: property.name,
  bedrooms,
  bathrooms,
  parking,
  photos: property.photos.sort((a, b) => a.position - b.position).map(({ path }) => path),
});
