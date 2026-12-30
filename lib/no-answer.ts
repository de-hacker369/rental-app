/**
 * Why no answer came back from the server. For someone who is logged out, proxy.ts answers with the log in page,
 * and to a form that looks the same as broken internet. Trying again would never help, so the form must say it.
 */
export async function whyNoAnswer(): Promise<"loggedOut" | "unsure"> {
  try {
    const area = `/${location.pathname.split("/")[1]}`; // the first page of the owner or the tenant
    const { type } = await fetch(area, { method: "HEAD", redirect: "manual", cache: "no-store" });
    return type === "opaqueredirect" ? "loggedOut" : "unsure";
  } catch {
    return "unsure";
  }
}
