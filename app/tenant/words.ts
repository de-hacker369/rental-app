import { monthNames } from "@/lib/moved-out";
import { monthStart, onePayment, paidTime, toDate } from "@/lib/rent";
import { english, type Words } from "@/lib/speak";
import type { TenancyView } from "@/lib/tenancies";

/** The payment period that is not paid yet: its months, and what is still to pay of it when the tenant stays. */
export function nextMonths({ start, rent, monthsPerPayment, details }: TenancyView, words: Words = english) {
  const terms = { start, rent, monthsPerPayment };
  const { periodsPaid } = paidTime(terms, details.paid);
  const first = periodsPaid * monthsPerPayment;
  return {
    amount: (periodsPaid + 1) * onePayment(terms) - details.paid,
    months: monthNames({ from: toDate(monthStart(start, first)), to: toDate(monthStart(start, first + monthsPerPayment) - 1) }, words),
  };
}
