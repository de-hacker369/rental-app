// Works out paid until, days late and amount owed. The rules are in PROJECT.md.

/** A plain calendar date, such as "2026-12-29". It has no clock time, so no time zone can move it. */
export type CalendarDate = string;

export type Payment = {
  id: string;
  /** Whole shillings. A correction can be 0, when the money never came at all. */
  amount: number;
  status: "waiting" | "confirmed" | "not received";
  /** The id of the payment that this record replaces, when it is a correction. */
  corrects?: string;
};

export type Tenancy = {
  start: CalendarDate;
  /** Whole shillings a month. */
  rent: number;
  monthsPerPayment: number;
  /** Set only when the owner marks "Moved out". The contract's end date does not stop the rent. */
  movedOutOn?: CalendarDate;
};

export type RentStatus = {
  /** null when no full month has been paid. */
  paidUntil: CalendarDate | null;
  daysLate: number;
  /** Whole shillings, never below 0. */
  owed: number;
};

const DAY = 24 * 60 * 60 * 1000;

function parts(date: CalendarDate) {
  const [year, month, day] = date.split("-").map(Number);
  return { year, month, day };
}

/** Counts days in UTC, where every day has 24 hours, and never reads the device's time zone. */
function toDayNumber(date: CalendarDate) {
  const { year, month, day } = parts(date);
  const number = Date.UTC(year, month - 1, day) / DAY;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || toDate(number) !== date) {
    throw new Error(`Not a calendar date: ${date}`);
  }
  return number;
}

function toDate(dayNumber: number): CalendarDate {
  const time = new Date(dayNumber * DAY);
  return Number.isNaN(time.getTime()) ? "" : time.toISOString().slice(0, 10);
}

/**
 * The day number on which a rent month starts. Month 0 starts on the first day.
 * A tenancy that starts on the 31st uses the last day of shorter months.
 */
function monthStart(start: CalendarDate, month: number) {
  const first = parts(start);
  const lastDay = new Date(Date.UTC(first.year, first.month + month, 0)).getUTCDate();
  return Date.UTC(first.year, first.month - 1 + month, Math.min(first.day, lastDay)) / DAY;
}

/** How many rent months have started, counting one that starts on this very day. */
function monthsStarted(start: CalendarDate, day: number) {
  const first = parts(start);
  const now = parts(toDate(day));
  const months = (now.year - first.year) * 12 + now.month - first.month;
  return Math.max(0, monthStart(start, months) <= day ? months + 1 : months);
}

function checkWholeNumber(name: string, value: number, least: number) {
  if (!Number.isSafeInteger(value) || value < least) {
    throw new Error(`${name} must be a whole number, ${least} or more: ${value}`);
  }
}

/** Adds up confirmed payments. A confirmed correction replaces the payment it corrects. */
function confirmedTotal(payments: Payment[]) {
  const confirmed = payments.filter((payment) => payment.status === "confirmed");
  const ids = new Set(payments.map((payment) => payment.id));
  const replaced = new Set<string>();
  if (ids.size !== payments.length) throw new Error("Two payments have the same id");

  for (const { corrects } of confirmed) {
    if (corrects === undefined) continue;
    if (!ids.has(corrects)) throw new Error(`The corrected payment is missing: ${corrects}`);
    // To correct a payment again, correct its newest record. Otherwise both corrections would count.
    if (replaced.has(corrects)) throw new Error(`Corrected twice: ${corrects}`);
    replaced.add(corrects);
  }

  return confirmed.reduce((total, { id, amount }) => (replaced.has(id) ? total : total + amount), 0);
}

export function rentStatus(tenancy: Tenancy, payments: Payment[], today: CalendarDate): RentStatus {
  const { start, rent, monthsPerPayment, movedOutOn } = tenancy;
  checkWholeNumber("Rent", rent, 1);
  checkWholeNumber("Months per payment", monthsPerPayment, 1);
  toDayNumber(start);
  const now = toDayNumber(today);

  for (const { amount, corrects } of payments) {
    checkWholeNumber("Payment amount", amount, corrects === undefined ? 1 : 0);
  }
  const paid = confirmedTotal(payments);
  const monthsPaid = Math.floor(paid / rent);
  const firstUnpaidDay = monthStart(start, monthsPaid);

  // Rent is due for each whole payment period that has started.
  let monthsDue = Math.ceil(monthsStarted(start, now) / monthsPerPayment) * monthsPerPayment;
  let movedOut = false;
  if (movedOutOn !== undefined) {
    const lastDay = toDayNumber(movedOutOn);
    movedOut = lastDay <= now;
    // Someone who leaves early owes only the months he started.
    monthsDue = Math.min(monthsDue, monthsStarted(start, lastDay));
  }

  return {
    paidUntil: monthsPaid > 0 ? toDate(firstUnpaidDay - 1) : null,
    daysLate: movedOut ? 0 : Math.max(0, now - firstUnpaidDay),
    owed: Math.max(0, monthsDue * rent - paid),
  };
}
