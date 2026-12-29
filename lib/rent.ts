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

/** The confirmed payments that count. A confirmed correction replaces the payment it corrects. */
function countedPayments(payments: Payment[]) {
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
};

/** Everything a screen shows about one tenant's rent. */
export function rentDetails(tenancy: Tenancy, payments: Payment[], today: CalendarDate): RentDetails {
  const { status, now, paid, monthsPaid, monthsDue } = work(tenancy, payments, today);
  const { start, rent, monthsPerPayment } = tenancy;
  const toConfirm = sum(payments.filter((payment) => payment.status === "waiting"));
  const monthsSent = Math.floor((paid + toConfirm) / rent);
  const thisMonth = Math.max(0, monthsStarted(start, now) - 1);
  const first = status.owed > 0 ? Math.min(thisMonth, monthsPaid) : thisMonth;

  return {
    ...status,
    paid,
    movesIn: toDayNumber(start) > now ? start : null,
    toConfirm,
    partPaid: status.owed > 0 && paid % (rent * monthsPerPayment) !== 0,
    months: Array.from({ length: 6 }, (_, i) => {
      const month = first + i;
      return {
        start: toDate(monthStart(start, month)),
        status: month < monthsPaid ? "paid" : month < monthsSent ? "confirm" : month < monthsDue ? "owed" : "later",
      };
    }),
  };
}

export type RentGroup = "owes" | "confirm" | "paid" | "soon";

/**
 * The order of the Rent list: anyone who owes money first, even with 0 days late, then to confirm, then paid.
 * Last comes "soon": someone who moves in later and has not paid a full month, so nothing is owed or paid yet.
 */
export function rentGroup({ owed, toConfirm, paidUntil }: Pick<RentDetails, "owed" | "toConfirm" | "paidUntil">): RentGroup {
  return owed > 0 ? "owes" : toConfirm > 0 ? "confirm" : paidUntil ? "paid" : "soon";
}
