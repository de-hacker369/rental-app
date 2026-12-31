import "server-only";
import { cache } from "react";
import { readTerms, type Terms } from "./contract-words";
import { photoUrl } from "./photo-url";
import { supabaseForVisitor } from "./supabase";
import { dayOf, isCancelled } from "./tenancies";

// The contracts that this person may read. The database gives an owner all of theirs, and a tenant only their own.

type Row = {
  id: string;
  terms: unknown;
  signatures: { signer_id: string; signed_at: string; signer: { name: string } | null }[];
  tenancies: {
    id: string;
    tenant_id: string;
    home_name: string;
    unit_name: string;
    start_on: string;
    end_on: string;
    monthly_rent: number;
    months_per_payment: number;
    moved_out_on: string | null;
    tenant: { name: string } | null;
    units: { properties: { area: string; photos: { path: string; position: number }[] } | null } | null;
  };
};
const columns = `id, terms, signatures (signer_id, signed_at, signer:profiles (name)),
  tenancies!inner (id, tenant_id, home_name, unit_name, start_on, end_on, monthly_rent, months_per_payment, moved_out_on,
    tenant:profiles (name), units (properties (area, photos (path, position))))`;

export type Contract = Terms & {
  id: string;
  tenancyId: string;
  /** The day each side signed, or null. */
  ownerSigned: string | null;
  tenantSigned: string | null;
  signed: boolean;
  movedOutOn: string | null;
  cancelled: boolean;
  photo?: string;
};

function toContract({ id, terms, signatures, tenancies: tenancy }: Row): Contract {
  const byTenant = signatures.find(({ signer_id }) => signer_id === tenancy.tenant_id);
  const byOwner = signatures.find(({ signer_id }) => signer_id !== tenancy.tenant_id);
  const property = tenancy.units?.properties ?? null;
  const [photo] = (property?.photos ?? []).sort((a, b) => a.position - b.position);
  return {
    ...readTerms(terms, {
      owner: byOwner?.signer?.name ?? "Owner",
      tenant: tenancy.tenant?.name ?? "Tenant",
      homeName: tenancy.home_name,
      unitName: tenancy.unit_name,
      area: property?.area ?? null,
      start: tenancy.start_on,
      end: tenancy.end_on,
      rent: tenancy.monthly_rent,
      monthsPerPayment: tenancy.months_per_payment,
    }),
    id,
    tenancyId: tenancy.id,
    ownerSigned: byOwner ? dayOf(byOwner.signed_at) : null,
    tenantSigned: byTenant ? dayOf(byTenant.signed_at) : null,
    signed: Boolean(byOwner && byTenant),
    movedOutOn: tenancy.moved_out_on,
    cancelled: isCancelled({ start: tenancy.start_on, movedOutOn: tenancy.moved_out_on }),
    photo: photo && photoUrl(photo.path),
  };
}

/** All contracts of the person who asks. */
export async function getContracts(): Promise<Contract[]> {
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase.from("contracts").select(columns).returns<Row[]>();
  if (error) throw new Error(`Could not read the contracts (${error.code})`);
  return data.map(toContract);
}

/** One contract. Null when it does not exist, and also when it belongs to someone else. */
export const getContract = cache(async (id: string): Promise<Contract | null> => {
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase.from("contracts").select(columns).eq("id", id).maybeSingle<Row>();
  if (error) throw new Error(`Could not read the contract (${error.code})`);
  return data && toContract(data);
});
