import "server-only";
import { newestMoveOuts, newestNumber, type MoveOutRow } from "./moved-out";
import { photoUrl } from "./photo-url";
import { paymentStories, rentDetails, type Payment, type RentDetails } from "./rent";
import { leavingOf, stayOf, type AnswerRow, type Stay } from "./staying";
import { supabaseForVisitor } from "./supabase";
import { today } from "./today";

// One tenancy with all its payments. The tenant and the owner read the same thing here, so both see the same figures.

type PaymentRow = {
  id: string;
  amount: number;
  method: string;
  reference: string | null;
  paid_on: string;
  receipt_path: string | null;
  status: Payment["status"];
  reason: string | null;
  corrects: string | null;
  created_at: string;
  answered_at: string | null;
};
type TenancyRow = {
  id: string;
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
  cancelled_by: "owner" | "tenant" | null;
  application_id: string | null;
  tenant_id: string;
  tenant: { name: string } | null;
  move_outs: MoveOutRow[];
  stay_answers: AnswerRow[];
  units: { id: string; property_id: string; properties: { photos: { path: string; position: number }[] } | null } | null;
  payments: PaymentRow[];
};

const columns = `id, home_name, unit_name, start_on, end_on, monthly_rent, months_per_payment, moved_out_on, move_out_reason, signed_at, contract_version, cancelled_by, application_id, tenant_id,
  tenant:profiles (name), move_outs (number, marked_at, undone_at), stay_answers (number, last_on, paid_until, full_rent, after_move_out, answered_at, sent_before), units (id, property_id, properties (photos (path, position))),
  payments (id, amount, method, reference, paid_on, receipt_path, status, reason, corrects, created_at, answered_at)`;

export type PaymentEntry = {
  /** The id of the payment as it was sent. */
  id: string;
  /** The newest record. Only this one can be corrected. */
  newestId: string;
  /** What counts now, after any correction. */
  amount: number;
  sentAmount: number;
  status: Payment["status"];
  method: string;
  reference: string | null;
  paidOn: string;
  answeredOn: string | null;
  /** Why it was not received. */
  reason: string | null;
  hasPhoto: boolean;
  corrections: { id: string; amount: number; reason: string; on: string }[];
  covers: { from: string; to: string } | null;
  /** Paid until after this payment. */
  paidUntil: string | null;
};
export type TenancyView = {
  id: string;
  tenantId: string;
  name: string;
  homeName: string;
  unitName: string;
  homeId: string | null;
  unitId: string | null;
  photo?: string;
  start: string;
  /** The last day in the contract. The rent goes on until the owner marks "Moved out". */
  end: string;
  rent: number;
  monthsPerPayment: number;
  movedOutOn: string | null;
  moveOutReason: string | null;
  /** The day the owner marked "Moved out". Undo counts from here. Null for someone who left before the app kept it. */
  markedOn: string | null;
  /** The last time that "Moved out" was undone. Both sides see it. */
  undone: { markedOn: string; undoneOn: string } | null;
  /** The day the second one signed. Null: nothing counts yet, no rent and no payment. */
  signedOn: string | null;
  /** The number of the newest contract. */
  version: number;
  cancelledBy: "owner" | "tenant" | null;
  applicationId: string | null;
  /** Staying or leaving. */
  stay: Stay;
  details: RentDetails;
  /** Newest first. */
  payments: PaymentEntry[];
};

/** The calendar day in Dar es Salaam. */
export const dayOf = (time: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Dar_es_Salaam", dateStyle: "short" }).format(new Date(time));

function toView(row: TenancyRow, now: string): TenancyView {
  const terms = { start: row.start_on, rent: row.monthly_rent, monthsPerPayment: row.months_per_payment, movedOutOn: row.moved_out_on ?? undefined };
  const payments = row.payments
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
    .map((payment) => ({ ...payment, corrects: payment.corrects ?? undefined, paidOn: payment.paid_on }));

  const entries = paymentStories(terms, payments).map(({ first, corrections, amount, covers, paidUntil }) => ({
    id: first.id,
    newestId: (corrections.at(-1) ?? first).id,
    amount,
    sentAmount: first.amount,
    status: first.status,
    method: first.method,
    reference: first.reference,
    paidOn: first.paid_on,
    answeredOn: first.answered_at && dayOf(first.answered_at),
    reason: first.reason,
    hasPhoto: first.receipt_path !== null,
    corrections: corrections.map(({ id, amount, reason, created_at }) => ({ id, amount, reason: reason ?? "", on: dayOf(created_at) })),
    covers,
    paidUntil,
  }));
  const stay = stayOf(terms, row.stay_answers, newestNumber(row.move_outs), payments, now);
  const { open, undone } = newestMoveOuts(row.move_outs);
  const [photo] = (row.units?.properties?.photos ?? []).sort((a, b) => a.position - b.position);

  return {
    id: row.id,
    tenantId: row.tenant_id,
    name: row.tenant?.name ?? "Tenant",
    homeName: row.home_name,
    unitName: row.unit_name,
    homeId: row.units?.property_id ?? null,
    unitId: row.units?.id ?? null,
    photo: photo && photoUrl(photo.path),
    start: row.start_on,
    end: row.end_on,
    rent: row.monthly_rent,
    monthsPerPayment: row.months_per_payment,
    movedOutOn: row.moved_out_on,
    moveOutReason: row.move_out_reason,
    markedOn: open ? dayOf(open.marked_at) : null,
    undone: undone ? { markedOn: dayOf(undone.marked_at), undoneOn: dayOf(undone.undone_at) } : null,
    signedOn: row.signed_at && dayOf(row.signed_at),
    version: row.contract_version,
    cancelledBy: row.cancelled_by,
    applicationId: row.application_id,
    stay,
    details: rentDetails({ ...terms, leaving: leavingOf(stay) }, payments, now),
    payments: entries.reverse(),
  };
}

/** One of the two cancelled it. The database then "ends" it the day before it starts, so nothing is owed. */
export const isCancelled = ({ start, movedOutOn }: Pick<TenancyView, "start" | "movedOutOn">) => movedOutOn !== null && movedOutOn < start;

/** A tenant's own tenancies: where they live now, or wait to sign, first, then the newest. Not the ones that were cancelled. */
export async function getMyTenancies(tenantId: string): Promise<TenancyView[]> {
  const supabase = await supabaseForVisitor();
  const [{ data, error }, now] = await Promise.all([supabase.from("tenancies").select(columns).eq("tenant_id", tenantId).order("start_on", { ascending: false }).returns<TenancyRow[]>(), today()]);
  if (error) throw new Error(`Could not read the rent (${error.code})`);
  return data.map((row) => toView(row, now)).filter((tenancy) => !isCancelled(tenancy)).sort((a, b) => Number(a.movedOutOn !== null) - Number(b.movedOutOn !== null));
}

/** One tenancy, for its owner. The database gives nothing when it belongs to another owner. */
export async function getTenancy(id: string): Promise<TenancyView | null> {
  const supabase = await supabaseForVisitor();
  const [{ data, error }, now] = await Promise.all([supabase.from("tenancies").select(columns).eq("id", id).maybeSingle<TenancyRow>(), today()]);
  if (error) throw new Error(`Could not read the rent (${error.code})`);
  return data && toView(data, now);
}

/** One payment with its tenancy, for the owner. The id can also be the id of a correction. */
export async function getPayment(id: string) {
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase.from("payments").select("tenancy_id").eq("id", id).maybeSingle<{ tenancy_id: string }>();
  if (error) throw new Error(`Could not read the payment (${error.code})`);
  const tenancy = data && (await getTenancy(data.tenancy_id));
  return tenancy && findPayment([tenancy], id);
}

export function findPayment(tenancies: TenancyView[], id: string) {
  for (const tenancy of tenancies) {
    const entry = tenancy.payments.find((payment) => payment.id === id || payment.corrections.some((correction) => correction.id === id));
    if (entry) return { tenancy, entry };
  }
  return null;
}

/** After "Moved out". Undo: yes, or why not. The tenant who left also gets the name of the owner, and the phone number while undo is possible or rent is owed. */
export async function getAfterMovingOut(id: string): Promise<{ undo: "yes" | "no" | "late" | "taken" | "has home"; owner?: string; phone?: string | null } | null> {
  const supabase = await supabaseForVisitor();
  const { data, error } = await supabase.rpc("after_moving_out", { p_tenancy: id });
  if (error) throw new Error(`Could not read what comes after moving out (${error.code})`);
  return data;
}
