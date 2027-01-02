import { english, type Words } from "./speak";

/** The calendar day in Dar es Salaam. Never after the day of the app. */
export function dayAdded(moment: string, today: string) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Dar_es_Salaam" }).format(new Date(moment));
  return day < today ? day : today;
}

/** Good morning, Amina. The clock in Dar es Salaam. The demo date is fixed, but the hour is real. */
export function greeting(name: string, { t: { dashboard: say } }: Words = english, now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Dar_es_Salaam", hour: "2-digit", hourCycle: "h23" }).format(now));
  return hour >= 4 && hour < 12 ? say.morning(name) : hour >= 12 && hour < 17 ? say.afternoon(name) : say.evening(name);
}
