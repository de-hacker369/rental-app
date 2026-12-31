// This phone remembers the private links of the visits it asked for, so they are easy to find again. Nothing goes to the server.
const place = "visits";
export type Remembered = { token: string; home: string; day: string };

const none: Remembered[] = [];
let words = "";
let list = none;
const listeners = new Set<() => void>();

export function remembered(): Remembered[] {
  let now = "";
  try {
    now = localStorage.getItem(place) ?? "";
  } catch {
    // A private window may refuse. Then nothing is remembered.
  }
  if (now === words) return list;
  words = now;
  try {
    const read: unknown = JSON.parse(now || "[]");
    list = Array.isArray(read) ? read.filter((one) => /^[\w-]{43}$/.test(one?.token) && typeof one.home === "string" && /^\d{4}-\d{2}-\d{2}$/.test(one.day)) : none;
  } catch {
    list = none;
  }
  return list;
}
export const nothing = () => none;
export function watch(listener: () => void) {
  listeners.add(listener);
  addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    removeEventListener("storage", listener);
  };
}

function write(next: Remembered[]) {
  try {
    localStorage.setItem(place, JSON.stringify(next));
  } catch {
    // The link itself still works.
  }
  for (const listener of listeners) listener();
}
export const remember = (visit: Remembered) => write([visit, ...remembered().filter(({ token }) => token !== visit.token)].slice(0, 5));
export const forget = (token: string) => remembered().some((visit) => visit.token === token) && write(remembered().filter((visit) => visit.token !== token));
