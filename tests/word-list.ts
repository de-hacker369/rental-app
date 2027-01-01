// Makes docs/swahili-words.md: every Swahili sentence next to the English one, with a number. Belmont corrects by number.
import { datesIn } from "../lib/words";
import { allSentences, type Sentence } from "./words";

/** The heading above the sentences of each part. */
const pages: [heading: string, ...parts: string[]][] = [
  ["Menus, buttons and messages on many pages", "language", "menu", "common", "app"],
  ["What is wrong in a form", "checks"],
  ["First page", "welcome", "kinds"],
  ["Areas and the list of homes", "where", "list", "home", "bottom"],
  ["The page of one home, and its photos", "guestHome", "photos"],
  ["Ask to visit", "ask", "remembered"],
  ["The private link of a visit", "link", "again"],
  ["Invite and application", "invite", "apply", "agree"],
  ["Log in, forgot password and new password", "login", "forgot", "newPassword"],
  ["Account and details", "account", "you", "details"],
  ["Tenant: My rent", "myRent", "monthStatus", "rent", "undone", "paymentSteps"],
  ["Tenant: before the first payment", "before", "applied"],
  ["Tenant: staying or leaving", "stay", "leave", "lastDay", "lostStay"],
  ["Tenant: record a payment", "pay", "payProblems", "paymentChecks", "methods", "receiptPhoto"],
  ["Tenant: a payment and its receipt", "payment", "receiptText", "reasons"],
  ["Tenant: my home", "myHome", "outReasons"],
  ["Tenant: the contract", "contract", "contractTime", "contractProblems", "different", "lostSign", "cancel", "cancelChecks"],
  ["Help", "help"],
  ["When something goes wrong", "wrong"],
  ["Privacy policy and Terms of use", "sample", "privacy", "terms"],
];

/** The words that we are least sure about, with our question. */
const unsure: [path: string, question: string][] = [
  ["link.yourLink", 'Is "kiungo cha siri" clear for a private link? "Link" is another way.'],
  ["apply.passwordHint", '"Herufi" means letters. Is it clear for letters and numbers together?'],
  ["kinds.apartment", '"Apartimenti", or just "Apartment"?'],
  ["list.filters", 'The button that makes the list shorter. "Chuja", or "Vichujio"?'],
  ["list.sort", 'For the order of the list, such as the lowest rent first. "Mpangilio", or "Panga kwa"?'],
  ["list.titleIn", '"Nyumba za Tegeta", or "Nyumba zilizopo Tegeta"?'],
  ["list.title", "The title above the list of homes."],
  ["contract.yourPlace", '"Makazi yako Sinza", or "Nyumba yako Sinza"?'],
  ["cancel.button", '"Ghairi", "Futa" or "Sitisha"? We use "ghairi" on every page.'],
  ["common.copy", '"Nakili", or "Copy"?'],
  ["common.print", '"Chapisha", or "Print"?'],
  ["common.light", '"Mwanga" and "giza" for the light and dark colours.'],
  ["account.app", '"Programu", or "App"?'],
  ["guestHome.ownMeter", "For a home with its own electricity meter."],
  ["list.meter", "The same, as a choice above the list."],
  ["stay.sure", '"Orodha ya wazi" for the public list. Is it clear?'],
  ["common.rightFormat", "A screen reader says it when a field is right."],
  ["home.toMoveIn", "The money that someone pays before moving in."],
  ["home.monthEach", "For rooms with the same rent: the rent of each room."],
  ["login.busy", "On the button while it is busy. The same for \"Unatoka\" and \"Unasaini\"."],
  ["menu.lookAround", "In the menu, for a tenant who wants to look at other homes."],
  ["methods.Cash", '"Taslimu", or "Keshi"?'],
  ["myRent.askUndo", '"Kutengua" for taking a mistake back.'],
  ["myHome.share", '"Shiriki" for sending something to others. Or "Tuma"?'],
  ["leave.onlyEarlier", '"Kurudisha mapema" and "kusogeza mbele" for a day that moves. Is it clear which way?'],
  ["before.move", "A short step in a list: the day to move in."],
  ["payProblems.loggedOut", '"Umetoka kwenye akaunti" for "you are logged out".'],
  ["myRent.dueNow", "For rent in the first 3 days, before it is late."],
  ["applied.noTitle", "A kind title when the owner said no."],
  ["contract.notRight", "Above the phone number of the owner, before signing."],
];

const line = (number: number, { swahili, english }: Pick<Sentence, "swahili" | "english">, more = "") => `**${number}.** ${swahili}<br>${english}${more && `<br>_${more}_`}\n`;

export function wordList() {
  const { list } = allSentences();
  const known = new Set(pages.flatMap(([, ...parts]) => parts));
  const forgotten = [...new Set(list.map(({ page }) => page))].filter((page) => !known.has(page));
  const same = ({ swahili, english }: Sentence) => `${english}|${swahili}`;
  // A month count of 1 never happens in the app, and long sentences read the same with 1.
  const useful = list.filter(({ path, english }) => !path.endsWith(" 1)") || english.length < 50);

  const done = new Set<string>();
  const text: string[] = [];
  let number = 0;
  const add = (one: Sentence, more?: string) => {
    if (done.has(same(one))) return;
    done.add(same(one));
    text.push(line(++number, one, more));
  };

  text.push("## We are not sure about these\n");
  const missing = unsure.filter(([path]) => !list.some((one) => one.path === path)).map(([path]) => path);
  for (const [path, question] of unsure) for (const one of list.filter((each) => each.path === path)) add(one, question);

  text.push("## Days, months and times\n");
  const [english, swahili] = [datesIn("en"), datesIn("sw")];
  const each = (make: (words: typeof english) => string[]) => ({ english: make(english).join(", "), swahili: make(swahili).join(", ") });
  const week = Array.from({ length: 7 }, (_, i) => `2027-01-${String(i + 3).padStart(2, "0")}`);
  const months = Array.from({ length: 12 }, (_, i) => `2027-${String(i + 1).padStart(2, "0")}-01`);
  const dates = [
    each((words) => week.map((day) => words.wholeDay(day).split(" ")[0])),
    each((words) => week.map((day) => words.shortDay(day).split(" ")[0])),
    each((words) => months.map(words.monthName)),
    each((words) => months.map(words.shortMonth)),
    each((words) => ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00"].map(words.clock)),
  ];
  for (const one of dates) text.push(line(++number, one));

  for (const [heading, ...parts] of pages) {
    text.push(`## ${heading}\n`);
    for (const part of parts) for (const one of useful.filter(({ page }) => page === part)) add(one);
  }
  const intro = `# The Swahili words, round 1

Each number has the Swahili sentence first, and the English one below it. Write only the number and your words, such as: **12. Maneno mapya**. Skip what is good.

- Words between ‹ and › are filled in by the app: a name, a day, an amount or a number.
- {} is a piece that looks different on the page, such as an email address.
- [words](place) is a link. Only the words in the brackets change.
- A sentence that stands on more pages is here once. Your correction counts for all of them.
- The owner's pages come in round 2. The contract keeps its own text.

There are ${number} sentences. Start with the first ${unsure.length}.
`;
  return { text: [intro, ...text].join("\n"), missing, forgotten };
}
