import { appName } from "../../app-name";
import type { rent as english } from "../en/rent";

const months = (number: number) => (number === 1 ? "mwezi 1" : `miezi ${number}`);

export const rent: typeof english = {
  rent: {
    late: (number) => `Imechelewa siku ${number}`,
    part: "Sehemu ya malipo",
    nothing: "Hakuna",
    span: (from, to) => `${from} hadi ${to}`,
    list: (first, last) => `${first} na ${last}`,
  },

  receiptText: {
    title: `Risiti ya ${appName}`,
    received: (amount) => `Kiasi kilichopokelewa: TZS ${amount}`,
    from: (name) => `Kutoka kwa: ${name}`,
    home: (home) => `Nyumba: ${home}`,
    paidOn: (day) => `Ililipwa: ${day}`,
    paidBy: (way) => `Njia ya malipo: ${way}`,
    covers: (months) => `Malipo ya: ${months}`,
    paidUntil: (day) => `Imelipwa hadi: ${day}`,
  },

  methods: { "M-Pesa": "M-Pesa", Airtel: "Airtel", Bank: "Benki", Cash: "Taslimu" },

  reasons: {
    "The money is not in my account": "Pesa haijaingia kwenye akaunti yangu",
    "The amount is wrong": "Kiasi si sahihi",
    "The reference is wrong": "Namba ya muamala si sahihi",
  },

  outReasons: {
    "The contract ended": "Mkataba uliisha",
    "The tenant chose to leave": "Mpangaji aliamua kuhama",
    "Rent was not paid": "Kodi haikulipwa",
    "Another reason": "Sababu nyingine",
  },

  paymentChecks: {
    amount: "Andika kiasi",
    numbers: "Tumia namba tu",
    least: "Angalau 1,000",
    most: "Kiasi ni kikubwa mno",
    referenceLong: "Fupisha, isizidi herufi 100",
    referenceBank: "Nakili kutoka kwenye risiti au ujumbe wa benki",
    reference: (method) => `Nakili kutoka kwenye ujumbe wa ${method}`,
    dayPaid: "Chagua siku uliyolipa",
    notYet: "Siku hii bado haijafika",
    tooOld: "Hii ni zamani mno",
  },

  lastDay: {
    tooLate: (number) => `Kodi inalipwa kwa ${months(number)} kila mara. Ili ukae zaidi, kwanza lipa kodi ya ${number === 1 ? "mwezi ujao" : `${months(number)} ijayo`}.`,
    untilPaid: (day) => `Hadi ${day}, mwisho wa muda uliolipia`,
    untilChosen: (day) => `Hadi ${day}, siku uliyochagua. Unaweza tu kuchagua siku ya mapema zaidi.`,
    untilMonthPaid: (day) => `Hadi ${day}, mwisho wa mwezi wa mwisho uliolipia`,
    untilMonth: (day) => `Hadi ${day}, mwisho wa mwezi huu wa kodi`,
    choose: "Chagua siku yako ya mwisho",
    passed: "Siku hii imepita",
    onlyEarlier: (day) => `Ulichagua ${day}. Unaweza tu kuchagua siku ya mapema zaidi.`,
  },

  lostStay: {
    "stay-gone": () => "Haijahifadhiwa. Mkataba huu ulikuwa umeshafungwa.",
    "stay-out": (owner) => `Haijahifadhiwa. ${owner} ameweka "Amehama" sasa hivi.`,
    "stay-early": () => "Haijahifadhiwa. Mkataba wako bado haujaanza.",
  },

  different: {
    start: "Siku ya kuanza",
    end: "Siku ya mwisho",
    rent: "Kodi kwa mwezi",
    pay: "Unalipa",
    every: (number) => `Kila ${months(number)}`,
  },

  lostSign: {
    "sign-changed": (owner) => `Hujasaini. ${owner} amebadilisha mkataba sasa hivi.`,
    "sign-late": () => "Hujasaini. Siku ya kuanza imepita.",
    "sign-cancelled": () => "Hujasaini. Hii imeghairiwa sasa hivi, na hudaiwi chochote.",
    "sign-gone": () => "Hujasaini. Mkataba huu hauwezi kusainiwa tena.",
    "cancel-signed": () => "Haijaghairiwa. Nyote wawili mmeshasaini. Bado unaweza kughairi mkataba.",
    "cancel-waiting": (owner) => `Haijaghairiwa. Malipo yako yanasubiri jibu la ${owner}.`,
    "cancel-paid": () => "Haijaghairiwa. Malipo yameshathibitishwa.",
    "cancel-late": () => "Haijaghairiwa. Siku ya kuanza imepita.",
    "cancel-already": (owner) => `${owner} ameshaghairi hii.`,
    "cancel-gone": () => "Haijaghairiwa. Hii ilikuwa imeshafungwa.",
  },

  contractTime: {
    starts: (day) => `Mkataba unaanza ${day}`,
    ended: "Mkataba umeisha",
    today: "Mkataba unaisha leo",
    days: (number) => `Mkataba unaisha baada ya siku ${number}`,
    months: (number) => `Mkataba unaisha baada ya ${months(number)}`,
  },

  cancelChecks: {
    reason: "Andika sababu",
    long: "Fupisha, isizidi herufi 300",
  },
};
