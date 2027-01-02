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

/** Round 2. The numbers of round 1 stay as they are, so these come after it. */
const ownerPages: typeof pages = [
  ["Owner: menu and first page", "ownerMenu", "dashboard", "nextUp", "waitingCard", "newOwner"],
  ["Owner: short words about a home, a room or a contract", "homeNews", "boxes", "signs", "stayNews", "movedOutAsk"],
  ["Owner: Rent", "rentPage", "rentRow", "monthKey", "monthLegend", "rentTable"],
  ["Owner: one tenant", "ownerTenant", "talk", "tell", "outForm", "oldRent", "lostOut", "youUndid", "cancelMove"],
  ["Owner: a payment", "ownerPayment", "answerPay", "refusePay", "correctPay"],
  ["Owner: visits and applications", "requests", "answerAsk", "oneVisit", "oneAsk"],
  ["Owner: the ready messages for WhatsApp, and the invite link", "messages", "inviteCard"],
  ["Owner: homes", "ownerHome", "listed"],
  ["Owner: add a property", "propertyForm", "propertyChecks", "photoTiles"],
  ["Owner: edit a property", "editHome"],
  ["Owner: Money and costs", "moneyPage", "moneyWhy", "homeCosts", "costType", "costWord", "costForm"],
  ["Owner: contracts", "papers", "onePaper", "changePaper", "lostOwner"],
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

const ownerUnsure: typeof unsure = [
  ["moneyPage.page", 'In the menu, for profit and costs. "Pesa", or "Mapato"?'],
  ["moneyPage.netProfit", '"Faida halisi", or only "Faida"?'],
  ["moneyPage.title", "The title of the Money page."],
  ["moneyPage.made", "The first line of the Money page."],
  ["moneyPage.lookNow", '"Iangalie Tegeta" for a home that needs a look.'],
  ["moneyPage.slowed", '"Imeshuka" for a home that earned less than before.'],
  ["moneyWhy.areNotPaid", 'Such as "Chumba 2 bado kodi". Or "Chumba 2 hajalipa"?'],
  ["costType.tax", '"Kodi" alone is the rent here, so we wrote "Kodi ya serikali". Or "Ushuru"?'],
  ["homeNews.empty", '"Wazi" for a home without a tenant. It can also mean "open". Or "Haina mpangaji"?'],
  ["homeNews.toConfirm", '"150,000 ya kuthibitisha" for money that you still confirm.'],
  ["homeNews.manyDue", "For rent in the first 3 days, before it is late."],
  ["homeNews.owesFor", "Which month is not paid."],
  ["ownerMenu.new", 'The button at the top on a computer. "Ongeza", or "Mpya"?'],
  ["dashboard.comingNext", '"Yanayofuata" for what happens in the next weeks.'],
  ["rentPage.needs", '"Anakuhitaji" for a tenant who waits for you.'],
  ["monthKey.later", "Under the boxes of the months, for a month that comes later."],
  ["boxes.signing", "A home between an accepted application and the last signature."],
  ["ownerTenant.undo", '"Tengua" for taking a mistake back.'],
  ["talk.agree", "Above the ideas for a talk about late rent."],
  ["oneAsk.meet", "The title above a new application."],
  ["oneAsk.notThisTime", "A kind title after you said no."],
  ["oneAsk.ready", "After you accepted someone."],
  ["answerAsk.acceptVisit", 'The button for a visit. "Kubali aje kuona"?'],
  ["ownerHome.findTenant", "The title of an empty home."],
  ["ownerHome.asGuest", '"Mgeni" for someone without an account.'],
  ["propertyForm.titleTwo", "The title above the photos of a new home."],
  ["propertyForm.every", "For a rent that is paid every 3, 6 or 12 months."],
  ["propertyForm.house", 'To choose between a house, an apartment and rooms. "Nyumba", or "Nyumba nzima"?'],
  ["photoTiles.makeFirst", "The button that moves a photo to the first place."],
  ["papers.signed", "How many contracts both sides have signed."],
];

const line = (number: number, { swahili, english }: Pick<Sentence, "swahili" | "english">, more = "") => `**${number}.** ${swahili}<br>${english}${more && `<br>_${more}_`}\n`;

export function wordList() {
  const { list } = allSentences();
  const known = new Set([...pages, ...ownerPages].flatMap(([, ...parts]) => parts));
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
  const missing = [...unsure, ...ownerUnsure].filter(([path]) => !list.some((one) => one.path === path)).map(([path]) => path);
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

  const addPages = (some: typeof pages) => {
    for (const [heading, ...parts] of some) {
      text.push(`## ${heading}\n`);
      for (const part of parts) for (const one of useful.filter(({ page }) => page === part)) add(one);
    }
  };
  addPages(pages);
  const roundOne = number;
  text.push("# Round 2: the owner's pages\n", "## New: we are not sure about these\n");
  for (const [path, question] of ownerUnsure) for (const one of list.filter((each) => each.path === path)) add(one, question);
  const roundTwoUnsure = number - roundOne;
  addPages(ownerPages);
  const intro = `# The Swahili words

Each number has the Swahili sentence first, and the English one below it. Write only the number and your words, such as: **12. Maneno mapya**. Skip what is good.

- Words between ‹ and › are filled in by the app: a name, a day, an amount or a number.
- {} is a piece that looks different on the page, such as an email address.
- [words](place) is a link. Only the words in the brackets change.
- A sentence that stands on more pages is here once. Your correction counts for all of them.
- The contract keeps its own text.

Numbers 1 to ${roundOne} are round 1: the pages for guests and tenants. Belmont approved them on 2 January 2027, without corrections.

**Numbers ${roundOne + 1} to ${number} are round 2: the owner's pages.** They are at the end, under "Round 2". Start there with the first ${roundTwoUnsure}.

In round 2, a sentence that was already in round 1 is not here again.
`;
  return { text: [intro, ...text].join("\n"), missing, forgotten };
}
