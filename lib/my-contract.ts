import "server-only";
import { getContracts, type Contract } from "./contracts";
import { differences } from "./signing";
import { english, type Words } from "./speak";
import type { TenancyView } from "./tenancies";
import { today } from "./today";
import type { MyApplication } from "./visits";

/** What the tenant can do before the rent starts to count. The tenant reads a contract only after the owner signed it. */
export type MySigning = {
  /** waits: the owner signs first. changing: the owner made a new one and did not sign it yet. */
  state: "waits" | "changing" | "sign" | "late" | "signed";
  /** The one to sign, or the one that both signed. */
  contract: Contract | null;
  older: Contract[];
  changes: ReturnType<typeof differences>;
  comparedWith: "contract" | "application" | null;
};

/** What is different from the contract that the tenant could read before, or from what they applied for. */
export function compare(contract: Contract | null, old: Contract | undefined, applications: MyApplication[], words: Words = english): Pick<MySigning, "changes" | "comparedWith"> {
  const applied = applications.find(({ tenancyId }) => tenancyId === contract?.tenancyId);
  const before = old ?? (applied && { start: applied.moveIn, rent: applied.rent, monthsPerPayment: applied.months });
  const changes = contract && before ? differences(before, contract, words) : [];
  return { changes, comparedWith: !changes.length ? null : old ? "contract" : "application" };
}

export async function getMySigning(tenancy: TenancyView, applications: MyApplication[]): Promise<MySigning> {
  const contracts = await getContracts(tenancy.id);
  const contract = contracts.find(({ newest }) => newest) ?? null;
  const older = contracts.filter(({ newest }) => !newest);
  return {
    state: tenancy.signedOn ? "signed" : tenancy.start < await today() ? "late" : contract ? "sign" : tenancy.version > 1 ? "changing" : "waits",
    contract,
    older,
    ...compare(contract, older[0], applications),
  };
}
