import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { Fold } from "@/components/fold";
import { Icon, RentIcon } from "@/components/icons";
import { HomeNews } from "@/components/menu-news";
import { DueCard, LeavingCard, MeetCard, NotReceived, PartWords, QuestionCard, StayingCard } from "@/components/my-stay";
import { MyTop } from "@/components/my-top";
import { PaymentList } from "@/components/payment-pieces";
import { SavedNote } from "@/components/saved-note";
import { UndoneNews } from "@/components/undone-news";
import { heading } from "@/components/visit-pieces";
import { PaymentSteps } from "@/components/payment-steps";
import { YearStrip } from "@/components/year-strip";
import { getWords } from "@/lib/get-words";
import { allSent, isLate, lateWords } from "@/lib/home-words";
import { isNews, outReasonWords, owedMonths, undoUntil } from "@/lib/moved-out";
import { whatsAppLink } from "@/lib/phone";
import { getMyApplications } from "@/lib/applicant";
import { getMySigning } from "@/lib/my-contract";
import { getMyHome } from "@/lib/my-home";
import { homePlace, methodWords } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { isLost, lostWords } from "@/lib/signing";
import { isLostStay, lostStayWords, timeToMeet } from "@/lib/staying";
import { getAfterMovingOut, getMyTenancies, type TenancyView } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName, money } from "@/lib/words";
import { ApplicationList, Applied } from "./applied";
import { Before } from "./before";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.myRent.page };
}

function Fact({ label, value, pink = false }: { label: string; value: string; pink?: boolean }) {
  return (
    <div>
      <dt className="text-[15px] leading-5 text-soft">{label}</dt>
      <dd className={`text-[17px] leading-6 font-semibold ${pink ? "text-late" : ""}`}>{value}</dd>
    </div>
  );
}

async function MovedOutCard({ tenancy, owner }: { tenancy: TenancyView; owner: string }) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { myRent: say } = t;
  const { movedOutOn, moveOutReason, details } = tenancy;
  const months = details.owed ? owedMonths(tenancy, details.paid, details.owed, words) : "";
  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h2 className="text-base leading-[22px] text-soft">{say.youMovedOut}</h2>
        <p className="text-[27px] leading-9 font-semibold">{fullDate(movedOutOn!)}</p>
        {moveOutReason && <p className="text-[15px] leading-5 text-soft wrap-anywhere">{say.said(owner, outReasonWords(moveOutReason, words))}</p>}
      </div>
      <dl className="flex flex-wrap justify-between gap-x-6 gap-y-3 border-t border-line pt-3">
        <Fact label={months ? say.unpaidFor(months) : say.unpaid} value={details.owed ? `TZS ${money(details.owed)}` : say.nothing} pink={details.owed > 0} />
        {details.paidUntil && <Fact label={say.paidUntil} value={fullDate(details.paidUntil)} />}
      </dl>
    </Card>
  );
}

/** The phone number comes from the database only while undo is possible or rent is still owed. */
async function AskOwner({ owner, phone, undoDay }: { owner: string; phone: string; undoDay: string | null }) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { myRent: say } = t;
  return (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>{undoDay ? say.wrong : say.stillOwe}</h2>
      <p className="text-pretty text-[17px] leading-[23px]">{undoDay ? say.askUndo(owner, fullDate(undoDay)) : say.askPay(owner)}</p>
      <ButtonLink href={whatsAppLink(phone)} target="_blank" rel="noopener noreferrer" className="[&>svg]:-mt-1">
        <Icon name="chat" /> {say.askOnWhatsApp(owner)}
      </ButtonLink>
    </Card>
  );
}

/** Paid until, first and biggest, and the months of this contract year. */
async function PaidUntilCard({ tenancy, today }: { tenancy: TenancyView; today: string }) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { myRent: say } = t;
  const { paidUntil, owed, daysLate, daysLeft, payBy, movesIn, paid, year } = tenancy.details;
  const news = allSent(tenancy.details) ? say.toConfirm : daysLate ? lateWords(daysLate, words) : payBy ? say.dueNow : owed ? say.owedNow : paidUntil ? (daysLeft ? say.daysLeft(daysLeft) : say.lastDay) : "";
  const month = today.slice(0, 7);
  const pink = isLate(tenancy.details);
  return (
    <Card className="flex flex-col gap-4 sm:col-span-2 lg:col-span-3 lg:gap-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pb-1">
          <h2 className="text-base leading-[22px] text-soft">{paidUntil ? say.rentPaidUntil : movesIn ? say.moveInOn : say.startedOn}</h2>
          {news && <p className={`-mt-1 shrink-0 rounded-[13px] bg-page px-3 pt-2 pb-1 text-[17px] leading-[22px] font-semibold ${pink ? "text-late" : "text-accent"}`}>{news}</p>}
        </div>
        <p className={`text-[27px] leading-9 font-semibold lg:text-[34px] lg:leading-[44px] ${pink ? "text-late" : ""}`}>{fullDate(paidUntil ?? movesIn ?? tenancy.start)}</p>
        {pink && <p className="pt-1 text-[17px] leading-[23px]">{say.youOwe(`TZS\u00a0${money(owed)}`)}</p>}
        {!paidUntil && paid > 0 && <p className="text-[15px] leading-5 text-soft">{say.soFar(money(paid))}</p>}
      </div>
      <YearStrip months={year.months.map(({ start, status }) => ({ name: words.shortMonth(start), status, now: start.slice(0, 7) === month }))} />
    </Card>
  );
}

/** What the tenant can do now: follow the payment that waits, send it again, or add one. */
async function PayCard({ tenancy, owner, today }: { tenancy: TenancyView; owner: string | null; today: string }) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { myRent: say } = t;
  const { details, payments, start } = tenancy;
  const { next, owed, movesIn } = details;
  const waiting = payments.find(({ status }) => status === "waiting");
  if (waiting) return <PaymentSteps entry={waiting} owner={owner} today={today} />;

  const leave = (
    <ButtonLink look="second" href="/tenant/leave">
      {say.leave}
    </ButtonLink>
  );
  const [newest] = payments;
  if (newest?.status === "not received") {
    return (
      <Card className="flex flex-col gap-4 pb-5">
        <NotReceived tenancy={tenancy} />
        {next && <NextPayment amount={next.amount} dueOn={next.dueOn} owed={owed > 0} />}
        <PartWords tenancy={tenancy} />
        <ButtonLink href={`/tenant/pay?again=${newest.id}`} className="mt-auto">
          {say.sendAgain}
        </ButtonLink>
        {owed > 0 && leave}
      </Card>
    );
  }
  if (!newest) {
    return (
      <Card className="flex flex-col items-center justify-center gap-3 pt-7 pb-5 text-center">
        <span className="flex size-16 items-center justify-center rounded-[18px] bg-page text-accent">
          <RentIcon />
        </span>
        <h2 className="text-[21px] leading-7 font-semibold">{say.noPayments}</h2>
        <p className="max-w-[300px] pb-1 text-balance text-[17px] leading-[23px] text-soft">
          {next
            ? (movesIn ? say.firstBeforeMove : say.firstWasDue)(`TZS\u00a0${money(next.amount)}`, fullDate(movesIn ?? start))
            : (movesIn ? say.beforeMove : say.wasDue)(fullDate(movesIn ?? start))}
        </p>
        <ButtonLink href="/tenant/pay">{say.add}</ButtonLink>
      </Card>
    );
  }
  return (
    <Card className="flex flex-col gap-4 pb-5">
      {next && <NextPayment amount={next.amount} dueOn={next.dueOn} owed={owed > 0} />}
      <PartWords tenancy={tenancy} />
      <p className="text-[15px] leading-5 text-pretty text-soft">{say.payFirst}</p>
      <ButtonLink href="/tenant/pay" className="mt-auto">
        {say.add}
      </ButtonLink>
      {owed > 0 && leave}
    </Card>
  );
}

async function NextPayment({ amount, dueOn, owed }: { amount: number; dueOn: string; owed: boolean }) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { myRent: say } = t;
  return (
    <div>
      <h2 className="text-base leading-[22px] text-soft">{owed ? say.owe : say.next}</h2>
      <p className={`text-[27px] leading-9 font-semibold ${owed ? "text-late" : ""}`}>TZS {money(amount)}</p>
      <p className={`text-[17px] leading-[23px] ${owed ? "font-semibold text-late" : "text-soft"}`}>{owed ? say.dueSince(fullDate(dueOn)) : say.dueOn(fullDate(dueOn))}</p>
    </div>
  );
}

/** More payments than this, and the older ones fold into one line. */
const SHOWN = 4;

async function PaymentsCard({ tenancy, today }: { tenancy: TenancyView; today: string }) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { myRent: say } = t;
  const { payments, movedOutOn, details } = tenancy;
  const { paid, total } = details.year;
  const list = (entries: TenancyView["payments"]) => <PaymentList entries={entries} href="/tenant/payments" today={today} receipts />;
  const older = payments.length - SHOWN;
  return (
    <Card className={`flex flex-col ${movedOutOn ? "lg:col-span-3" : "sm:col-span-2 lg:col-span-3"}`}>
      <h2 className="pb-2 text-[19px] leading-[26px] font-semibold">{say.payments}</h2>
      <div className="border-t border-line">{list(payments.slice(0, SHOWN))}</div>
      {older > 0 && (
        <Fold words={say.older(older)} className="-mx-1 pb-2">
          {list(payments.slice(SHOWN))}
        </Fold>
      )}
      {!movedOutOn && (
        <div className="mt-auto flex flex-col gap-2 border-t border-line pt-4 pb-2">
          <p className="flex flex-wrap justify-between gap-x-4 text-base leading-[22px]">
            <span className="text-soft">{say.paidThisYear}</span>
            <span className="font-semibold">
              {say.of(money(paid), money(total))}
            </span>
          </p>
          <div aria-hidden="true" className="h-2 overflow-hidden rounded-[4px] bg-line">
            <div className="h-full rounded-[4px] bg-paid" style={{ width: `${(paid / total) * 100}%` }} />
          </div>
        </div>
      )}
    </Card>
  );
}

async function ContractCard({ tenancy }: { tenancy: TenancyView }) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { myRent: say } = t;
  const rows = [
    { icon: "doc", title: t.rent.span(fullDate(tenancy.start), fullDate(tenancy.end)), words: say.dates },
    { icon: "rent", title: say.aMonth(money(tenancy.rent)), words: say.paidEvery(tenancy.monthsPerPayment) },
  ] as const;
  return (
    <Card className="lg:col-span-2">
      <h2 className="pb-2 text-[19px] leading-[26px] font-semibold">{say.contract}</h2>
      <ul className="divide-y divide-line border-y border-line">
        {rows.map(({ icon, title, words: about }) => (
          <li key={icon} className="flex items-center gap-3.5 py-3">
            <span className="text-accent">
              <Icon name={icon} />
            </span>
            <span>
              <span className="block text-balance text-[17px] leading-[23px] font-semibold">{title}</span>
              <span className="block text-[15px] leading-5 text-soft">{about}</span>
            </span>
          </li>
        ))}
      </ul>
      <ButtonLink look="second" href="/tenant/contract" className="mt-4 mb-1">
        {say.seeContract}
      </ButtonLink>
    </Card>
  );
}

export default async function MyRent({ searchParams }: { searchParams: Promise<{ saved?: string; now?: string; not?: string }> }) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { myRent: say } = t;
  const person = await only("tenant");
  const { saved, now, not } = await searchParams;
  const [[tenancy, ...older], home, applications] = await Promise.all([getMyTenancies(person.id), getMyHome(person.id), getMyApplications()]);
  const day = await today();
  const name = firstName(person.name);
  const news = <HomeNews has={Boolean(tenancy)} />;

  if (!tenancy) {
    return (
      <>
        {news}
        {isLost(not) && <ErrorMessage>{lostWords(not, "tenant", applications[0]?.owner ?? say.theOwner, words)}</ErrorMessage>}
        <Applied name={name} applications={applications} />
      </>
    );
  }

  const { payments, movedOutOn, undone } = tenancy;
  const after = movedOutOn ? await getAfterMovingOut(tenancy.id) : null;
  const ownerName = firstName(after?.owner ?? home?.owner?.name ?? say.owner);
  const olderHomes = older
    .filter((old) => old.payments.length)
    .map((old) => (
      <Card key={old.id} className="pb-1 sm:col-span-2 lg:col-span-5">
        <h2 className="text-[19px] leading-[26px] font-semibold">{homePlace(old, words)}</h2>
        <p className="text-[15px] leading-5 text-soft">{[old.movedOutOn && say.movedOutOn(fullDate(old.movedOutOn)), old.details.owed > 0 && say.amountUnpaid(money(old.details.owed))].filter(Boolean).join(", ")}</p>
        <PaymentList entries={old.payments} href="/tenant/payments" today={day} receipts />
      </Card>
    ));
  // Until both have signed, nothing is owed. After that the first payment comes, until the start day.
  if (!movedOutOn && (!tenancy.signedOn || (!payments.length && tenancy.start >= day))) {
    return (
      <>
        {news}
        <Before name={name} tenancy={tenancy} home={home} signing={await getMySigning(tenancy, applications)} now={now} not={not}>
          {olderHomes}
        </Before>
      </>
    );
  }

  // The form sends the tenant here when the first try was already saved, with other details.
  const first = payments.find(({ id }) => id === saved);
  // Someone who moved out can apply for a new home. It shows above the old one.
  const looking = movedOutOn ? applications.filter(({ moveIn, status, cancelled }) => (status !== "accepted" || cancelled) && moveIn > movedOutOn) : [];
  const { stay, details } = tenancy;
  const waits = details.toConfirm > 0;
  const mine = { tenancy, owner: ownerName, today: day };
  // What matters most now comes first. It can also hold the payment button, and then the payment card is not needed.
  const top = movedOutOn
    ? null
    : stay.on
      ? <LeavingCard {...mine} />
      : timeToMeet(details, stay)
        ? <MeetCard {...mine} phone={home?.owner?.phone ?? null} />
        : details.payBy && payments.length
          ? <DueCard tenancy={tenancy} />
          : stay.ask
            ? <QuestionCard {...mine} />
            : stay.answer === "staying" && !details.owed && !waits && payments[0]?.status !== "not received"
              ? <StayingCard tenancy={tenancy} />
              : null;
  const pay = !top || waits || stay.ask ? <PayCard tenancy={tenancy} owner={home?.owner?.name ?? null} today={day} /> : null;
  return (
    <>
      {news}
      <MyTop
        title={movedOutOn ? say.hello(name) : say.welcome(name)}
        place={homePlace(tenancy, words)}
        area={home?.area ?? null}
        photo={tenancy.photo}
        link={{ href: "/tenant/my-home", words: movedOutOn ? say.seeOldHome : say.seeHome }}
      />
      {first && (
        <ErrorMessage>
          {[say.alreadySent(`TZS\u00a0${money(first.sentAmount)}`, methodWords(first, words), fullDate(first.paidOn)), first.status === "waiting" && say.ifWrong].filter(Boolean).join(" ")}
        </ErrorMessage>
      )}
      {isLost(not) && <ErrorMessage>{lostWords(not, "tenant", home?.owner?.name ?? say.theOwner, words)}</ErrorMessage>}
      {undone && !movedOutOn && isNews(undone.undoneOn, day) && <UndoneNews undone={undone} owner={ownerName} livesHere />}
      {isLostStay(not) && <ErrorMessage>{lostStayWords(not, ownerName, words)}</ErrorMessage>}
      {now === "staying" && !stay.on && !movedOutOn && <SavedNote>{say.savedStaying(ownerName)}</SavedNote>}
      {now === "leaving" && stay.on && !movedOutOn && <SavedNote>{say.savedLeaving(ownerName)}</SavedNote>}
      <ApplicationList title={say.applications} applications={looking} />
      <div className={`grid gap-4 sm:grid-flow-dense sm:grid-cols-2 lg:grid-cols-5 ${movedOutOn ? "items-start" : ""}`}>
        {movedOutOn ? (
          <div className="flex flex-col gap-4 lg:col-span-2">
            <MovedOutCard tenancy={tenancy} owner={ownerName} />
            {after?.phone && <AskOwner owner={ownerName} phone={after.phone} undoDay={after.undo === "yes" && tenancy.markedOn ? undoUntil(tenancy.markedOn) : null} />}
            {tenancy.signedOn && (
              <ButtonLink look="second" href="/tenant/contract">
                {say.readContract}
              </ButtonLink>
            )}
          </div>
        ) : (
          <>
            {top && <div className="sm:col-span-2 lg:col-span-2 *:h-full">{top}</div>}
            <PaidUntilCard tenancy={tenancy} today={day} />
            {pay && <div className={top ? "sm:col-span-2 lg:col-span-5" : "lg:col-span-2 *:h-full"}>{pay}</div>}
          </>
        )}
        {payments.length > 0 && <PaymentsCard tenancy={tenancy} today={day} />}
        {!movedOutOn && <ContractCard tenancy={tenancy} />}
        {olderHomes}
      </div>
    </>
  );
}
