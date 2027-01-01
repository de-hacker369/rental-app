import "server-only";
import type { Cost, CostType, MoneyHome } from "./money";
import { isId } from "./payment";
import type { Payment } from "./rent";
import { supabaseForVisitor } from "./supabase";
import { dayAdded } from "./clock";
import { today } from "./today";

type CostRow = { id: string; unit_id: string | null; type: CostType; amount: number; spent_on: string; note: string | null };
type PropertyRow = {
  id: string;
  name: string;
  type: MoneyHome["type"];
  costs: CostRow[];
  units: {
    id: string;
    name: string;
    monthly_rent: number;
    created_at: string;
    tenancies: {
      signed_at: string | null;
      start_on: string;
      monthly_rent: number;
      months_per_payment: number;
      moved_out_on: string | null;
      payments: { id: string; amount: number; status: Payment["status"]; corrects: string | null; paid_on: string }[];
    }[];
  }[];
};

const costColumns = "id, unit_id, type, amount, spent_on, note";
const columns = `id, name, type, costs (${costColumns}),
  units (id, name, monthly_rent, created_at, tenancies (signed_at, start_on, monthly_rent, months_per_payment, moved_out_on, payments (id, amount, status, corrects, paid_on)))`;

const toCost = ({ id, unit_id, type, amount, spent_on, note }: CostRow): Cost => ({ id, unitId: unit_id, type, amount, on: spent_on, note });

/** Rent and costs of one owner's homes. The database gives costs only to their owner, and "owner_id" leaves out other owners' listed homes. */
export async function getMoneyHomes(ownerId: string): Promise<MoneyHome[]> {
  const supabase = await supabaseForVisitor();
  const [{ data, error }, now] = await Promise.all([supabase.from("properties").select(columns).eq("owner_id", ownerId).order("name").returns<PropertyRow[]>(), today()]);
  if (error) throw new Error(`Could not read the costs (${error.code})`);
  return data.map(({ id, name, type, units, costs }) => ({
    id,
    name,
    type,
    costs: costs.map(toCost),
    units: units
      .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))
      .map((unit) => ({
        id: unit.id,
        name: unit.name,
        rent: unit.monthly_rent,
        addedOn: dayAdded(unit.created_at, now),
        // It counts after both have signed. A move-in that was cancelled never counted: it "ended" the day before it started.
        tenancies: unit.tenancies.filter(({ signed_at, start_on, moved_out_on }) => signed_at && (!moved_out_on || moved_out_on >= start_on)).map(({ start_on, monthly_rent, months_per_payment, moved_out_on, payments }) => ({
          terms: { start: start_on, rent: monthly_rent, monthsPerPayment: months_per_payment, movedOutOn: moved_out_on ?? undefined },
          payments: payments.map(({ id, amount, status, corrects, paid_on }) => ({ id, amount, status, corrects: corrects ?? undefined, paidOn: paid_on })),
        })),
      })),
  }));
}

/** One cost, or null when it does not exist or belongs to someone else. */
export async function getCost(id: string): Promise<(Cost & { homeId: string }) | null> {
  if (!isId(id)) return null;
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase.from("costs").select(`property_id, ${costColumns}`).eq("id", id).maybeSingle<CostRow & { property_id: string }>();
  if (error) throw new Error(`Could not read the cost (${error.code})`);
  return data && { ...toCost(data), homeId: data.property_id };
}

export type HomeChoice = { id: string; name: string; units: { id: string; name: string }[] };

/** For the property and room fields of the form. */
export async function getHomeChoices(ownerId: string): Promise<HomeChoice[]> {
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase.from("properties").select("id, name, units (id, name)").eq("owner_id", ownerId).order("name").returns<HomeChoice[]>();
  if (error) throw new Error(`Could not read the homes (${error.code})`);
  return data.map((home) => ({ ...home, units: home.units.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true })) }));
}
