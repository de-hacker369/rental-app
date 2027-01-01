import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { areaName } from "./areas";
import type { Listing } from "./find-homes";
import { photoUrl } from "./photo-url";
import type { NearThing } from "./property";
import { onePayment } from "./rent";
import { settings } from "./supabase";
import { today } from "./today";

type UnitRow = {
  id: string;
  name: string;
  bedrooms: number;
  bathrooms: number;
  parking: boolean;
  monthly_rent: number;
  months_per_payment: number;
  free_from: string | null;
  property: {
    id: string;
    name: string;
    type: Listing["type"];
    area: string;
    water: string | null;
    electricity_meter: Listing["meter"];
    security: string | null;
    near: NearThing[];
    photos: { path: string; caption: string | null; position: number; unit_id: string | null }[];
  };
};

const columns = `id, name, bedrooms, bathrooms, parking, monthly_rent, months_per_payment, free_from,
  property:properties!inner (id, name, type, area, water, electricity_meter, security, near, photos (path, caption, position, unit_id))`;

/**
 * The homes on the public list, of every owner. It always asks as a stranger, also when someone is logged in,
 * so the map link, the owner and the tenants can never be part of the answer.
 */
export const getListings = cache(async (homeId?: string): Promise<Listing[]> => {
  const { url, key } = settings();
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  let query = supabase.from("units").select(columns).eq("on_public_list", true);
  if (homeId) query = query.eq("property_id", homeId);
  const [{ data, error }, now] = await Promise.all([query.returns<UnitRow[]>(), today()]);
  if (error) throw new Error(`Could not read the public list (${error.code})`);

  // Rooms of one property with the same price, size and months are one card.
  const groups = new Map<string, UnitRow[]>();
  for (const unit of data.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))) {
    const same = [unit.property.id, unit.monthly_rent, unit.months_per_payment, unit.bedrooms, unit.bathrooms, unit.parking].join();
    groups.set(same, [...(groups.get(same) ?? []), unit]);
  }
  return [...groups.values()].map((units) => {
    const [{ id, property, bedrooms, bathrooms, parking, monthly_rent: rent, months_per_payment: months }] = units;
    const photos = property.photos.filter(({ unit_id }) => !unit_id || units.some((unit) => unit.id === unit_id));
    return {
      id,
      homeId: property.id,
      name: property.name,
      type: property.type,
      area: areaName(property.area),
      photos: photos.sort((a, b) => a.position - b.position).map(({ path, caption }) => ({ url: photoUrl(path), caption })),
      bedrooms,
      bathrooms,
      parking,
      rent,
      months,
      moveIn: onePayment({ rent, monthsPerPayment: months }),
      freeFrom: units.map(({ free_from }) => (free_from && free_from > now ? free_from : null)),
      water: property.water,
      meter: property.electricity_meter,
      security: property.security,
      near: property.near,
    };
  });
});
