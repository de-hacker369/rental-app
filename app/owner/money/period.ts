import { periods, type Period } from "@/lib/money";

/** The months in the address. Anything strange shows 6. */
export const readPeriod = (value: unknown): Period => periods.find((period) => String(period) === value) ?? 6;
