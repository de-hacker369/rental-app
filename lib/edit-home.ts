import "server-only";
import { isId } from "./payment";
import type { NearThing, PropertyType } from "./property";
import { supabaseForVisitor } from "./supabase";
import { firstName } from "./words";

type UnitRow = {
  id: string;
  name: string;
  bedrooms: number;
  bathrooms: number;
  parking: boolean;
  monthly_rent: number;
  months_per_payment: number;
  free_from: string | null;
  tenancies: { id: string; moved_out_on: string | null; signed_at: string | null; tenant: { name: string } | null }[];
  viewings: { id: string }[];
  applications: { status: string; applicant: { name: string } | null }[];
};
type PropertyRow = {
  id: string;
  name: string;
  type: PropertyType;
  area: string;
  water: string | null;
  electricity_meter: "own" | "shared" | null;
  security: string | null;
  near: NearThing[];
  property_locations: { google_maps_link: string } | null;
  photos: { path: string; position: number; unit_id: string | null }[];
  costs: { unit_id: string | null }[];
  units: UnitRow[];
};

/** What must stay, so the home or room must stay too. */
export type Records = {
  /** People who live there now, or lived there before. */
  tenants: number;
  costs: number;
  /** Who asked to rent it and has no answer yet, or was accepted. */
  applicants: string[];
  /** Viewing requests may go away together with the home. */
  viewings: number;
};
export type EditUnit = Omit<UnitRow, "tenancies" | "viewings" | "applications"> & Records & {
  tenant: string | null;
  /** Accepted, but not signed by both. The price stays as it is for this person too. */
  coming: boolean;
};
export type EditHome = Omit<PropertyRow, "photos" | "costs" | "units" | "property_locations"> & Records & { mapLink: string; photos: string[]; units: EditUnit[] };

const columns = `id, name, type, area, water, electricity_meter, security, near,
  property_locations (google_maps_link), photos (path, position, unit_id), costs (unit_id),
  units (id, name, bedrooms, bathrooms, parking, monthly_rent, months_per_payment, free_from,
    tenancies (id, moved_out_on, signed_at, tenant:profiles (name)), viewings (id), applications (status, applicant:profiles (name)))`;

function toUnit({ tenancies, viewings, applications, ...unit }: UnitRow, costs: PropertyRow["costs"]): EditUnit {
  const now = tenancies.find(({ moved_out_on }) => !moved_out_on);
  return {
    ...unit,
    tenant: now ? firstName(now.tenant?.name ?? "Someone") : null,
    coming: Boolean(now && !now.signed_at),
    tenants: tenancies.length,
    costs: costs.filter(({ unit_id }) => unit_id === unit.id).length,
    applicants: applications.filter(({ status }) => status !== "declined").map(({ applicant }) => firstName(applicant?.name ?? "Someone")),
    viewings: viewings.length,
  };
}

/** Everything the edit pages need, or null when the home does not exist or belongs to someone else. */
export async function getEditHome(ownerId: string, id: string): Promise<EditHome | null> {
  if (!isId(id)) return null;
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase.from("properties").select(columns).eq("owner_id", ownerId).eq("id", id).maybeSingle<PropertyRow>();
  if (error) throw new Error(`Could not read the home (${error.code})`);
  if (!data) return null;
  const { property_locations, photos, costs, units: rows, ...property } = data;
  const units = rows.map((unit) => toUnit(unit, costs)).sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  const add = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0);
  return {
    ...property,
    mapLink: property_locations?.google_maps_link ?? "",
    photos: photos.filter(({ unit_id }) => !unit_id).sort((a, b) => a.position - b.position).map(({ path }) => path),
    units,
    tenants: add(units.map(({ tenants }) => tenants)),
    costs: costs.length,
    applicants: units.flatMap(({ applicants }) => applicants),
    viewings: add(units.map(({ viewings }) => viewings)),
  };
}
