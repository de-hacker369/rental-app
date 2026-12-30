// "Back" on a home opens the list again as it was, with the same filters. Only this tab remembers it.
const place = "last-list";

export function rememberList(address: string) {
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
