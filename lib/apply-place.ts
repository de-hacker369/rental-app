// "I have an account" on an application: after logging in, the person comes back to the same private link.
// The link stays in this tab and is not in the address of the log in page.
const place = "apply-place";

export function keepPlaceToApply() {
  try {
    sessionStorage.setItem(place, location.pathname);
  } catch {
    // Then the person opens the private link again.
  }
}

/** Only for someone who came from an application, and only once. */
export function placeToApply() {
  try {
    const path = sessionStorage.getItem(place) ?? "";
    sessionStorage.removeItem(place);
    return new URLSearchParams(location.search).get("then") === "apply" && /^\/(visit\/[\w-]{43}\/apply|join\/[\w-]{43})$/.test(path) ? path : null;
  } catch {
    return null;
  }
}
