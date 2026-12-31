import "server-only";
import { connection, scramble, withSecretKey } from "./login-limits";

// The two other jobs of the secret key, both on the server:
// 1. saving a visit request, with its limits, and 2. making the account of someone who applies with an accepted visit or a working invite.
// Give it no other job without the owner's yes. The database checks everything again.

export type VisitSaved = "saved" | "first" | "form" | "day" | "gone" | "asked" | "many" | "unknown";
type VisitRequest = { token: string; unitId: string | null; name: string; phone: string; day: string; time: string };

/** Without a unitId, someone chooses another time after a "no". */
export async function saveVisit({ token, unitId, name, phone, day, time }: VisitRequest, address: string): Promise<VisitSaved> {
  const { data, error } = await withSecretKey().rpc("ask_visit", {
    p_token: token,
    p_unit: unitId,
    p_name: name,
    p_phone: phone,
    p_day: day,
    p_time: time,
    p_connection: scramble(`visit ${connection(address)}`),
  });
  if (error) throw new Error(`Could not save the visit (${error.code})`);
  return data as VisitSaved;
}

type Applicant = { kind: "visit" | "invite"; token: string; name: string; email: string; password: string };

/**
 * One visit or invite makes at most one account. The database gives it a fixed number, so a try that stopped halfway
 * is picked up again. "used": the application was sent before. "email": someone else has this email.
 */
export async function makeAccount({ kind, token, name, email, password }: Applicant): Promise<"made" | "used" | "gone" | "many" | "email" | "weak"> {
  const secret = withSecretKey();
  const { data, error } = await secret.rpc("reserve_account", { p_kind: kind, p_token: token }).single<{ state: string; account: string | null }>();
  if (error) throw new Error(`Could not reserve the account (${error.code})`);
  if (data.state === "used" || data.state === "has account") return "used";
  if (data.state === "many") return "many";
  if (data.state !== "ready" || !data.account) return "gone";

  const id = data.account;
  const details = { email, password, email_confirm: true, user_metadata: { name } };
  const update = async () => (await secret.auth.admin.updateUserById(id, details)).error;
  const { data: before } = await secret.auth.admin.getUserById(id);
  let problem = before.user ? await update() : (await secret.auth.admin.createUser({ id, ...details })).error;
  // Two taps at the same moment: the other one just made this same account.
  if (problem && !before.user && (await secret.auth.admin.getUserById(id)).data.user) problem = await update();
  if (!problem) return "made";
  if (problem.code === "email_exists") return "email";
  if (problem.code === "weak_password") return "weak";
  throw new Error(`Could not make the account (${problem.code ?? problem.status})`);
}
