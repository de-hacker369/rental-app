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
  /** The day the money was paid. A correction keeps the day of the payment it corrects. */
  paidOn?: CalendarDate;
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
export function toDayNumber(date: CalendarDate) {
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
export function monthStart(start: CalendarDate, month: number) {
  const first = parts(start);
  const lastDay = new Date(Date.UTC(first.year, first.month + month, 0)).getUTCDate();
  return Date.UTC(first.year, first.month - 1 + month, Math.min(first.day, lastDay)) / DAY;
}

/** How many rent months have started, counting one that starts on this very day. */
export function monthsStarted(start: CalendarDate, day: number) {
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

/** The confirmed payments that count. A confirmed correction replaces the payment it corrects. */
export function countedPayments(payments: Payment[]) {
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

  return confirmed.filter(({ id }) => !replaced.has(id));
}

const sum = (payments: Payment[]) => payments.reduce((total, { amount }) => total + amount, 0);

/** Money received in one calendar month, such as "2026-12". */
export function collectedIn(month: string, payments: Payment[]) {
  return sum(countedPayments(payments).filter(({ paidOn }) => paidOn?.startsWith(`${month}-`)));
}

function work(tenancy: Tenancy, payments: Payment[], today: CalendarDate) {
  const { start, rent, monthsPerPayment, movedOutOn } = tenancy;
  checkWholeNumber("Rent", rent, 1);
  checkWholeNumber("Months per payment", monthsPerPayment, 1);
  toDayNumber(start);
  const now = toDayNumber(today);

  for (const { amount, corrects } of payments) {
    checkWholeNumber("Payment amount", amount, corrects === undefined ? 1 : 0);
  }
  const paid = sum(countedPayments(payments));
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

  const status: RentStatus = {
    paidUntil: monthsPaid > 0 ? toDate(firstUnpaidDay - 1) : null,
    daysLate: movedOut ? 0 : Math.max(0, now - firstUnpaidDay),
    owed: Math.max(0, monthsDue * rent - paid),
  };
  return { status, now, paid, monthsPaid, monthsDue };
}

export function rentStatus(tenancy: Tenancy, payments: Payment[], today: CalendarDate): RentStatus {
  return work(tenancy, payments, today).status;
}

export type RentMonth = {
  /** The day on which this rent month starts. */
  start: CalendarDate;
  status: "paid" | "owed" | "confirm" | "later";
};

export type RentDetails = RentStatus & {
  /** Days until the paid time ends. 0 on the last day, and when the rent is late. */
  daysLeft: number;
  /** What to pay next, and from which day it is due. Null after moving out. */
  next: { amount: number; dueOn: CalendarDate } | null;
  /** Confirmed money for the whole tenancy, in whole shillings. */
  paid: number;
  /** The first day of a tenancy that has not started yet. */
  movesIn: CalendarDate | null;
  /** Sent by the tenant, and not answered by the owner yet. */
  toConfirm: number;
  /** True when a payment covers only a part of a payment period that is due. */
  partPaid: boolean;
  /** Six rent months for the month strip. It starts at this month, or at the first one that is owed. */
  months: RentMonth[];
  /** The 12 rent months of this contract year, and how much of its rent is confirmed. */
  year: { months: RentMonth[]; paid: number; total: number };
};

/** Everything a screen shows about one tenant's rent. */
export function rentDetails(tenancy: Tenancy, payments: Payment[], today: CalendarDate): RentDetails {
  const { status, now, paid, monthsPaid, monthsDue } = work(tenancy, payments, today);
  const { start, rent, monthsPerPayment } = tenancy;
  const toConfirm = sum(payments.filter((payment) => payment.status === "waiting"));
  const monthsSent = Math.floor((paid + toConfirm) / rent);
  const thisMonth = Math.max(0, monthsStarted(start, now) - 1);
  const period = onePayment(tenancy);
  const periodsPaid = Math.floor(paid / period);
  const first = status.owed > 0 ? Math.min(thisMonth, monthsPaid) : thisMonth;
  const yearStart = Math.floor(thisMonth / 12) * 12;
  const monthsFrom = (from: number, length: number) =>
    Array.from({ length }, (_, i): RentMonth => {
      const month = from + i;
      return {
        start: toDate(monthStart(start, month)),
        status: month < monthsPaid ? "paid" : month < monthsSent ? "confirm" : month < monthsDue ? "owed" : "later",
      };
    });

  return {
    ...status,
    daysLeft: tenancy.movedOutOn === undefined ? Math.max(0, monthStart(start, monthsPaid) - 1 - now) : 0,
    next:
      tenancy.movedOutOn === undefined
        ? { amount: status.owed || (periodsPaid + 1) * period - paid, dueOn: toDate(monthStart(start, periodsPaid * monthsPerPayment)) }
        : null,
    paid,
    movesIn: toDayNumber(start) > now ? start : null,
    toConfirm,
    partPaid: status.owed > 0 && paid % period !== 0,
    months: monthsFrom(first, 6),
    year: { months: monthsFrom(yearStart, 12), paid: Math.min(12 * rent, Math.max(0, paid - yearStart * rent)), total: 12 * rent },
  };
}

/**
 * The rent months that start in these calendar months, from this one on, so many tenants fit under one row of names.
 * A month before the tenancy, or after moving out, is null.
 */
export function calendarMonths(tenancy: Tenancy, payments: Payment[], today: CalendarDate, count: number): { month: string; status: RentMonth["status"] | null }[] {
  const { paid, monthsPaid, monthsDue } = work(tenancy, payments, today);
  const waiting = sum(payments.filter(({ status }) => status === "waiting"));
  const monthsSent = Math.floor((paid + waiting) / tenancy.rent);
  const [first, now] = [parts(tenancy.start), parts(today)];
  const left = tenancy.movedOutOn?.slice(0, 7);
  return Array.from({ length: count }, (_, i) => {
    const month = toDate(Date.UTC(now.year, now.month - 1 + i, 1) / DAY).slice(0, 7);
    const n = (now.year - first.year) * 12 + now.month - first.month + i;
    const lives = n >= 0 && (left === undefined || month <= left);
    return { month, status: !lives ? null : n < monthsPaid ? "paid" : n < monthsSent ? "confirm" : n < monthsDue ? "owed" : "later" };
  });
}

export type RentGroup = "owes" | "confirm" | "paid" | "soon";

/**
 * The order of the Rent list: anyone who owes money first, even with 0 days late, then to confirm, then paid.
 * Last comes "soon": someone who moves in later and has not paid a full month, so nothing is owed or paid yet.
 */
export function rentGroup({ owed, toConfirm, paidUntil }: Pick<RentDetails, "owed" | "toConfirm" | "paidUntil">): RentGroup {
  return owed > 0 ? "owes" : toConfirm > 0 ? "confirm" : paidUntil ? "paid" : "soon";
}

/** One full payment. For a new tenant this is the full amount to move in. */
export function onePayment({ rent, monthsPerPayment }: Pick<Tenancy, "rent" | "monthsPerPayment">) {
  return rent * monthsPerPayment;
}

/** The full months that one payment adds, and paid until after it. "before" is the confirmed money before this payment. */
export function coverage({ start, rent }: Pick<Tenancy, "start" | "rent">, before: number, amount: number) {
  checkWholeNumber("Rent", rent, 1);
  toDayNumber(start);
  const first = Math.floor(before / rent);
  const next = Math.floor((before + amount) / rent);
  return {
    covers: next > first ? { from: toDate(monthStart(start, first)), to: toDate(monthStart(start, next) - 1) } : null,
    paidUntil: next > 0 ? toDate(monthStart(start, next) - 1) : null,
  };
}

export type PaymentStory<Row extends Payment> = {
  /** The payment as it was sent. It never changes. */
  first: Row;
  /** Its corrections, oldest first. The newest one counts. */
  corrections: Row[];
  /** What counts now, or what would count if the owner confirms it. */
  amount: number;
} & ReturnType<typeof coverage>;

/** Each payment with its corrections, and the months it covers. Give the payments from old to new. */
export function paymentStories<Row extends Payment>(tenancy: Tenancy, payments: Row[]): PaymentStory<Row>[] {
  countedPayments(payments); // refuses records that do not fit together
  const correctionOf = new Map(payments.flatMap((payment) => (payment.corrects === undefined ? [] : [[payment.corrects, payment] as const])));
  let before = 0;
  return payments
    .filter(({ corrects }) => corrects === undefined)
    .map((first) => {
      const corrections: Row[] = [];
      for (let next = correctionOf.get(first.id); next; next = correctionOf.get(next.id)) corrections.push(next);
      const amount = (corrections.at(-1) ?? first).amount;
      const story = { first, corrections, amount, ...coverage(tenancy, before, amount) };
      if (first.status === "confirmed") before += amount;
      return story;
    });
}
