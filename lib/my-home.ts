import "server-only";
import { cache } from "react";
import { photoUrl } from "./photo-url";
import { supabaseForVisitor } from "./supabase";

// "My home" and the owner's card in the menu. The database gives the phone number and the map only to someone who lives there.

type Row = {
  home_name: string;
  unit_name: string;
  start_on: string;
  moved_out_on: string | null;
  units: {
    bedrooms: number;
    bathrooms: number;
    parking: boolean;
    properties: { owner_id: string; type: string; area: string; water: string | null; electricity_meter: "own" | "shared" | null; security: string | null; photos: { path: string; position: number }[]; property_locations: { google_maps_link: string } | null } | null;
  } | null;
};
const columns = `home_name, unit_name, start_on, moved_out_on, units (bedrooms, bathrooms, parking,
  properties (owner_id, type, area, water, electricity_meter, security, photos (path, position), property_locations (google_maps_link)))`;

/** Phone and map are null for someone who moved out. */
export type MyHome = {
  homeName: string;
  unitName: string;
  start: string;
  movedOutOn: string | null;
  owner: { name: string; phone: string | null } | null;
  mapLink: string | null;
  photo: string | null;
  area: string | null;
  facts: { water: string | null; meter: "own" | "shared" | null; security: string | null; bedrooms: number; bathrooms: number; parking: boolean } | null;
};

/** Where the tenant lives now, or the last home. Null for someone without a home. */
export const getMyHome = cache(async (tenantId: string): Promise<MyHome | null> => {
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase.from("tenancies").select(columns).eq("tenant_id", tenantId).order("start_on", { ascending: false }).returns<Row[]>();
  if (error) throw new Error(`Could not read the home (${error.code})`);
  // A move-in that was cancelled "ended" before it started. It was never a home.
  const real = data.filter(({ start_on, moved_out_on }) => !moved_out_on || moved_out_on >= start_on);
  const row = real.find(({ moved_out_on }) => !moved_out_on) ?? real[0];
  if (!row) return null;

  // Nothing about the home of someone who moved out, also when it is on the public list now.
  const unit = row.moved_out_on ? null : row.units;
  const property = unit?.properties ?? null;
  const [people, phone] = await Promise.all([
    // A tenant can read the names of the owners they rent or rented from.
    supabase.from("profiles").select("id, name").eq("role", "owner").returns<{ id: string; name: string }[]>(),
    property && supabase.from("phone_numbers").select("phone").eq("person_id", property.owner_id).maybeSingle<{ phone: string }>(),
  ]);
  const failed = people.error ?? phone?.error;
  if (failed) throw new Error(`Could not read the owner (${failed.code})`);
  const owner = property ? people.data?.find(({ id }) => id === property.owner_id) : people.data?.length === 1 ? people.data[0] : undefined;
  const [photo] = (property?.photos ?? []).sort((a, b) => a.position - b.position);

  return {
    homeName: row.home_name,
    unitName: row.unit_name,
    start: row.start_on,
    movedOutOn: row.moved_out_on,
    owner: owner ? { name: owner.name, phone: phone?.data?.phone ?? null } : null,
    mapLink: property?.property_locations?.google_maps_link ?? null,
    photo: photo ? photoUrl(photo.path) : null,
    area: property?.area ?? null,
    facts: unit && property ? { water: property.water, meter: property.electricity_meter, security: property.security, bedrooms: unit.bedrooms, bathrooms: unit.bathrooms, parking: unit.parking } : null,
  };
});
