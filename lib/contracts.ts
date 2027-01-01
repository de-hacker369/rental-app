import "server-only";
import { cache } from "react";
import { readTerms, type Terms } from "./contract-words";
import { photoUrl } from "./photo-url";
import { signState, type SignState } from "./signing";
import { supabaseForVisitor } from "./supabase";
import { dayOf, isCancelled } from "./tenancies";
import { today } from "./today";

// The contracts that this person may read. The database gives an owner all of theirs, and a tenant only their own.

type Row = {
  id: string;
  version: number;
  created_at: string;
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
    move_out_reason: string | null;
    signed_at: string | null;
    contract_version: number;
    cancelled_at: string | null;
    cancelled_by: "owner" | "tenant" | null;
    application_id: string | null;
    tenant: { name: string } | null;
    units: { free_from: string | null; properties: { area: string; photos: { path: string; position: number }[] } | null } | null;
  };
};
const columns = `id, version, created_at, terms, signatures (signer_id, signed_at, signer:profiles (name)),
  tenancies!inner (id, tenant_id, home_name, unit_name, start_on, end_on, monthly_rent, months_per_payment, moved_out_on, move_out_reason, signed_at, contract_version, cancelled_at, cancelled_by, application_id,
    tenant:profiles (name), units (free_from, properties (area, photos (path, position))))`;

export type Contract = Terms & {
  id: string;
  tenancyId: string;
  tenantId: string;
  applicationId: string | null;
  version: number;
  /** Only the newest version counts and can be signed. */
  newest: boolean;
  madeOn: string;
  state: SignState;
  freeFrom: string | null;
  cancelledOn: string | null;
  cancelledBy: "owner" | "tenant" | null;
  /** Why it was cancelled. */
  reason: string | null;
  /** The day each side signed, or null. */
  ownerSigned: string | null;
  tenantSigned: string | null;
  signed: boolean;
  movedOutOn: string | null;
  cancelled: boolean;
  photo?: string;
};

function toContract({ id, version, created_at, terms, signatures, tenancies: tenancy }: Row, now: string): Contract {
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
    tenantId: tenancy.tenant_id,
    applicationId: tenancy.application_id,
    version,
    newest: version === tenancy.contract_version,
    madeOn: dayOf(created_at),
    state: signState({ ...tenancy, contracts: [{ version, signatures }] }, now),
    freeFrom: tenancy.units?.free_from ?? null,
    cancelledOn: tenancy.cancelled_at && dayOf(tenancy.cancelled_at),
    cancelledBy: tenancy.cancelled_by,
    reason: tenancy.cancelled_by && tenancy.move_out_reason,
    ownerSigned: byOwner ? dayOf(byOwner.signed_at) : null,
    tenantSigned: byTenant ? dayOf(byTenant.signed_at) : null,
    signed: Boolean(byOwner && byTenant),
    movedOutOn: tenancy.moved_out_on,
    cancelled: isCancelled({ start: tenancy.start_on, movedOutOn: tenancy.moved_out_on }),
    photo: photo && photoUrl(photo.path),
  };
}

/** All contracts of the person who asks, or only the versions of one tenancy. The newest version first. A tenant does not get a version that the owner has not signed. */
export async function getContracts(tenancyId?: string): Promise<Contract[]> {
  const supabase = await supabaseForVisitor();
  let query = supabase.from("contracts").select(columns).order("version", { ascending: false });
  if (tenancyId) query = query.eq("tenancy_id", tenancyId);
  const [{ data, error }, now] = await Promise.all([query.returns<Row[]>(), today()]);
  if (error) throw new Error(`Could not read the contracts (${error.code})`);
  return data.map((row) => toContract(row, now));
}

/** One contract. Null when it does not exist, and also when it belongs to someone else. */
export const getContract = cache(async (id: string): Promise<Contract | null> => {
  const supabase = await supabaseForVisitor();
  const [{ data, error }, now] = await Promise.all([supabase.from("contracts").select(columns).eq("id", id).maybeSingle<Row>(), today()]);
  if (error) throw new Error(`Could not read the contract (${error.code})`);
  return data && toContract(data, now);
});
