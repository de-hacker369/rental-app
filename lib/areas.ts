// Our own small list of areas in Dar es Salaam, and what lies next to each one. No map service.
// Each pair of neighbours is written once. "nearTo" reads it in both directions.

const neighbours: Record<string, string[]> = {
  Boko: ["Bunju", "Mbweni", "Tegeta"],
  Buguruni: ["Ilala", "Vingunguti", "Tabata", "Temeke"],
  Bunju: ["Mbweni"],
  "Chang'ombe": ["Temeke", "Keko", "Kurasini"],
  Goba: ["Salasala", "Madale", "Makongo", "Kimara", "Mbezi"],
  "Gongo la Mboto": ["Ukonga", "Pugu", "Kinyerezi"],
  Ilala: ["Kariakoo", "Magomeni", "Buguruni", "Chang'ombe"],
  Kariakoo: ["Upanga", "Posta", "Magomeni", "Keko"],
  Kawe: ["Mikocheni", "Mbezi Beach", "Makongo", "Mwenge"],
  Kibada: ["Kigamboni", "Mjimwema", "Toangoma"],
  Kibamba: ["Mbezi"],
  Kigamboni: ["Mjimwema", "Kurasini", "Tungi"],
  Kijitonyama: ["Sinza", "Mwenge", "Makumbusho", "Mikocheni", "Mwananyamala"],
  Kimara: ["Ubungo", "Mbezi", "Makuburi"],
  Kinondoni: ["Magomeni", "Mwananyamala", "Oysterbay", "Upanga"],
  Kinyerezi: ["Segerea", "Tabata", "Mbezi"],
  Kipawa: ["Ukonga", "Vingunguti", "Segerea"],
  Kunduchi: ["Mbezi Beach", "Tegeta", "Salasala"],
  Kurasini: ["Keko", "Mtoni"],
  Mabibo: ["Ubungo", "Manzese", "Makuburi", "Sinza"],
  Madale: ["Tegeta", "Salasala"],
  Magomeni: ["Manzese", "Mwananyamala"],
  Makongo: ["Mwenge", "Ubungo"],
  Makumbusho: ["Mwananyamala", "Mikocheni"],
  Makuburi: ["Tabata", "Ubungo"],
  Manzese: ["Sinza", "Ubungo"],
  Masaki: ["Oysterbay", "Msasani"],
  Mbagala: ["Mtoni", "Toangoma"],
  "Mbezi Beach": ["Salasala", "Goba"],
  Mikocheni: ["Msasani", "Mwenge"],
  Mjimwema: ["Tungi"],
  Msasani: ["Oysterbay"],
  Mtoni: ["Temeke", "Tandika"],
  Mwenge: ["Sinza"],
  Oysterbay: ["Upanga"],
  Posta: ["Upanga"],
  Pugu: ["Ukonga"],
  Salasala: ["Tegeta"],
  Segerea: ["Tabata"],
  Sinza: ["Ubungo", "Mwananyamala"],
  Tandika: ["Temeke", "Yombo"],
  Temeke: ["Keko", "Yombo"],
  Ubungo: ["Mwenge"],
  Vingunguti: ["Tabata", "Yombo"],
};

export const areas = [...new Set(Object.entries(neighbours).flatMap(([area, next]) => [area, ...next]))].sort((a, b) => a.localeCompare(b, "en"));

const letters = (words: string) => words.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** "sinza , Dar es Salaam" gives "Sinza". An area that is not in our list keeps its own name. */
export function areaName(area: string) {
  const name = area.split(",")[0].trim().replace(/\s+/g, " ");
  return areas.find((known) => letters(known) === letters(name)) ?? name;
}

export const sameArea = (a: string, b: string) => letters(areaName(a)) === letters(areaName(b));

/** How the owner's choice is saved. */
export const fullArea = (name: string) => `${name}, Dar es Salaam`;

/** "sinza" becomes "Sinza, Dar es Salaam". Any other words stay as they were typed. */
export const tidyArea = (typed: string) => (typed.includes(",") || !areas.includes(areaName(typed)) ? typed : fullArea(areaName(typed)));

/** One wrong, missing or extra letter, or two that changed places. */
function almost(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [restA, restB] = [a.slice(i), b.slice(i)];
  return restA.slice(1) === restB.slice(1) || restA.slice(1) === restB || restA === restB.slice(1) || (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2));
}

/** What to show while someone types: names that start with it, then names that hold it, then names that are almost the same. */
export function findAreas(typed: string, list: string[]) {
  const wanted = letters(typed.split(",")[0]);
  if (!wanted) return list;
  const starts = list.filter((name) => letters(name).startsWith(wanted));
  const holds = list.filter((name) => letters(name).includes(wanted) && !starts.includes(name));
  const found = [...starts, ...holds];
  return found.length ? found : list.filter((name) => almost(letters(name), wanted));
}

/** The area that someone means, when it is clear: the exact name, or the only one that fits. Otherwise their own words. */
export function meantArea(typed: string, list: string[]) {
  const name = areaName(typed);
  const exact = list.find((known) => sameArea(known, name));
  if (exact) return exact;
  const found = letters(name) ? findAreas(name, list) : [];
  return found.length === 1 ? found[0] : name;
}

const nextTo = (area: string) => [...(neighbours[area] ?? []), ...areas.filter((other) => neighbours[other]?.includes(area))];

/** The areas around one area, the closest first. At most two steps away. */
export function nearTo(area: string) {
  const start = areaName(area);
  const first = [...new Set(nextTo(start))];
  const second = [...new Set(first.flatMap(nextTo))].filter((name) => name !== start && !first.includes(name));
  return [...first, ...second];
}
