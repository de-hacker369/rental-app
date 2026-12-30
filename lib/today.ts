/** The demo date is fixed, so the figures match the design. Before real users, use the real date in Dar es Salaam. */
export const today = () => process.env.DEMO_TODAY || "2026-12-29";

/** The calendar day in Dar es Salaam. Never after the demo date. */
export function dayAdded(moment: string) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Dar_es_Salaam" }).format(new Date(moment));
  return day < today() ? day : today();
}
