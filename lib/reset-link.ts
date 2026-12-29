export type ResetLink = { access_token: string; refresh_token: string } | "expired";

declare global {
  interface Window {
    /** Used only when the browser blocks sessionStorage. */
    resetLink?: string;
  }
}

/**
 * Small script in the head of every page. A password reset link ends with secret tokens
 * after a #. Browsers never send that part to a server. This takes it out of the address
 * bar before anything else runs, and keeps it in this tab until the new password is saved.
 */
export const resetLinkScript = `(function () {
  var found = new URLSearchParams(location.hash.slice(1));
  if (!found.has("access_token") && !found.has("error_code")) return;
  history.replaceState(null, "", location.pathname + location.search);
  var link = "expired";
  if (found.get("access_token")) {
    if (found.get("type") !== "recovery") return;
    link = JSON.stringify({ access_token: found.get("access_token"), refresh_token: found.get("refresh_token") });
  }
  try { sessionStorage.setItem("reset-link", link); } catch (e) { window.resetLink = link; }
  if (location.pathname !== "/new-password") location.replace("/new-password");
})();`;

/** The link as text, or null. Text stays the same between reads, which React needs. */
export function readResetLink() {
  try {
    return sessionStorage.getItem("reset-link") ?? window.resetLink ?? null;
  } catch {
    return window.resetLink ?? null;
  }
}

export function forgetResetLink() {
  delete window.resetLink;
  try {
    sessionStorage.removeItem("reset-link");
  } catch {}
}
