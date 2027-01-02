import { appName } from "../../app-name";

// Words about rent, payments, staying and contracts that several pages share.

const months = (number: number) => (number === 1 ? "1 month" : `${number} months`);
const days = (number: number) => (number === 1 ? "1 day" : `${number} days`);

export const rent = {
  rent: {
    late: (number: number) => `${days(number)} late`,
    part: "Part of a payment",
    nothing: "Nothing",
    span: (from: string, to: string) => `${from} to ${to}`,
    list: (first: string, last: string) => `${first} and ${last}`,
  },

  /** The receipt as plain words, to share. */
  receiptText: {
    title: `${appName} receipt`,
    received: (amount: string) => `Amount received: TZS ${amount}`,
    from: (name: string) => `From: ${name}`,
    home: (home: string) => `Home: ${home}`,
    paidOn: (day: string) => `Paid on: ${day}`,
    paidBy: (way: string) => `Paid by: ${way}`,
    covers: (months: string) => `Covers: ${months}`,
    paidUntil: (day: string) => `Paid until: ${day}`,
  },

  /** The names of our four ways to pay. The database keeps the English ones. */
  methods: { "M-Pesa": "M-Pesa", Airtel: "Airtel", Bank: "Bank", Cash: "Cash" },

  /** Why a payment was not received. The database keeps the English words. */
  reasons: {
    "The money is not in my account": "The money is not in my account",
    "The amount is wrong": "The amount is wrong",
    "The reference is wrong": "The reference is wrong",
  },

  /** Why someone moved out. The database keeps the English words. */
  outReasons: {
    "The contract ended": "The contract ended",
    "The tenant chose to leave": "The tenant chose to leave",
    "Rent was not paid": "Rent was not paid",
    "Another reason": "Another reason",
  },

  paymentChecks: {
    amount: "Type the amount",
    numbers: "Use numbers only",
    least: "At least 1,000",
    most: "This is too much",
    referenceLong: "Make it shorter, 100 letters at most",
    referenceBank: "Copy it from your bank slip or message",
    reference: (method: string) => `Copy it from your ${method} message`,
    dayPaid: "Choose the day you paid",
    notYet: "This day has not come yet",
    tooOld: "This is too long ago",
  },

  lastDay: {
    tooLate: (number: number) => `Rent is paid ${months(number)} each time. To stay longer, pay the next ${months(number)} first.`,
    untilPaid: (day: string) => `Until ${day}, the end of your paid time`,
    untilChosen: (day: string) => `Until ${day}, the day you chose. You can only move it earlier.`,
    untilMonthPaid: (day: string) => `Until ${day}, the end of the last month that you paid`,
    untilMonth: (day: string) => `Until ${day}, the end of this rent month`,
    choose: "Choose your last day",
    passed: "This day has passed",
    onlyEarlier: (day: string) => `You chose ${day}. You can only move it earlier.`,
  },

  lostStay: {
    "stay-gone": () => "Not saved. This contract was already closed.",
    "stay-out": (owner: string) => `Not saved. ${owner} just marked "Moved out".`,
    "stay-early": () => "Not saved. Your contract has not started yet.",
  },

  different: {
    start: "Start day",
    end: "Last day",
    rent: "Rent a month",
    pay: "You pay",
    every: (number: number) => `Every ${months(number)}`,
  },

  /** For the tenant, when the owner was faster. */
  lostSign: {
    "sign-changed": (owner: string) => `Not signed. ${owner} just changed the contract.`,
    "sign-late": () => "Not signed. The start day has passed.",
    "sign-cancelled": () => "Not signed. This was just cancelled, and you owe nothing.",
    "sign-gone": () => "Not signed. This contract cannot be signed any more.",
    "cancel-signed": () => "Not cancelled. Both of you have signed now. You can still cancel the contract.",
    "cancel-waiting": (owner: string) => `Not cancelled. Your payment waits for ${owner}'s answer.`,
    "cancel-paid": () => "Not cancelled. A payment is already confirmed.",
    "cancel-late": () => "Not cancelled. The start day has passed.",
    "cancel-already": (owner: string) => `${owner} already cancelled this.`,
    "cancel-gone": () => "Not cancelled. This was already closed.",
  },

  contractTime: {
    starts: (day: string) => `Contract starts on ${day}`,
    ended: "Contract has ended",
    today: "Contract ends today",
    days: (number: number) => `Contract ends in ${days(number)}`,
    months: (number: number) => `Contract ends in ${months(number)}`,
  },

  cancelChecks: {
    reason: "Type a reason",
    long: "Make it shorter, 300 letters at most",
  },
};
