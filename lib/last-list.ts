// "Back" on a home opens the list again as it was, with the same filters. Only this tab remembers it.
const place = "last-list";
/** How far the list was scrolled. Only this open page knows it. */
let spot = { address: "", y: 0 };
let goingBack = false;

export function rememberList(address: string) {
  spot = { address, y: scrollY };
  goingBack = false;
  try {
    sessionStorage.setItem(place, address);
  } catch {
    // A private window may refuse. Back then opens the whole list.
  }
}

export function lastList() {
  try {
    const address = sessionStorage.getItem(place);
    return address?.startsWith("/homes") ? address : "/homes";
  } catch {
    return "/homes";
  }
}

/** Call it before the list opens again with "Back". */
export const backToSpot = () => (goingBack = spot.address === lastList());

/** For the list, when it opens: the place to return to, once. */
export function takeSpot() {
  const y = goingBack ? spot.y : null;
  goingBack = false;
  return y;
}
