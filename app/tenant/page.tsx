import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/button";
import { Card, PhotoTop } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { Fold } from "@/components/fold";
import { HeroPhoto } from "@/components/hero-photo";
import { Icon, RentIcon } from "@/components/icons";
import { keepLastTwoTogether } from "@/components/page-title";
import { HomeNews } from "@/components/menu-news";
import { PaymentList } from "@/components/payment-pieces";
import { PaymentSteps } from "@/components/payment-steps";
import { ThemeButton } from "@/components/theme-switch";
import { YearStrip } from "@/components/year-strip";
import { lateWords } from "@/lib/home-words";
import { getMyApplications } from "@/lib/applicant";
import { getMyHome } from "@/lib/my-home";
import { homePlace, methodWords } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { getMyTenancies, type TenancyView } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { count, firstName, fullDate, money, shortMonth } from "@/lib/words";

import { ApplicationList, Applied } from "./applied";

export const metadata: Metadata = { title: "My rent" };

function Fact({ label, value, pink = false }: { label: string; value: string; pink?: boolean }) {
  return (
    <div>
      <dt className="text-[15px] leading-5 text-soft">{label}</dt>
      <dd className={`text-[17px] leading-6 font-semibold ${pink ? "text-late" : ""}`}>{value}</dd>
    </div>
  );
}

function MovedOutCard({ tenancy }: { tenancy: TenancyView }) {
  const { movedOutOn, moveOutReason, details } = tenancy;
  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h2 className="text-base leading-[22px] text-soft">You moved out on</h2>
        <p className="text-[27px] leading-9 font-semibold">{fullDate(movedOutOn!)}</p>
        {moveOutReason && <p className="text-[15px] leading-5 text-soft">{`Owner: "${moveOutReason}"`}</p>}
      </div>
      <dl className="grid grid-cols-[1fr_auto] gap-4 border-t border-line pt-3">
        <Fact label="Unpaid rent" value={details.owed ? `TZS ${money(details.owed)}` : "Nothing"} pink={details.owed > 0} />
        {details.paidUntil && <Fact label="Paid until" value={fullDate(details.paidUntil)} />}
      </dl>
    </Card>
  );
}

/** Paid until, first and biggest, and the months of this contract year. */
function PaidUntilCard({ tenancy }: { tenancy: TenancyView }) {
  const { paidUntil, owed, daysLate, daysLeft, partPaid, movesIn, paid, year } = tenancy.details;
  const news = daysLate ? lateWords(daysLate) : owed ? (partPaid ? "Part paid" : "Owed now") : paidUntil ? (daysLeft ? `${count(daysLeft, "day")} left` : "Last day today") : "";
  const month = today().slice(0, 7);
  return (
    <Card className="flex flex-col gap-4 sm:col-span-2 lg:col-span-3 lg:gap-6">
      <div>
        <div className="flex items-center justify-between gap-3 pb-1">
          <h2 className="text-base leading-[22px] text-soft">{paidUntil ? "Your rent is paid until" : movesIn ? "You move in on" : "Your rent started on"}</h2>
          {news && <p className={`-mt-1 shrink-0 rounded-[13px] bg-page px-3 pt-2 pb-1 text-[17px] leading-[22px] font-semibold ${owed ? "text-late" : "text-accent"}`}>{news}</p>}
        </div>
        <p className={`text-[27px] leading-9 font-semibold lg:text-[34px] lg:leading-[44px] ${owed ? "text-late" : ""}`}>{fullDate(paidUntil ?? movesIn ?? tenancy.start)}</p>
        {!paidUntil && paid > 0 && <p className="text-[15px] leading-5 text-soft">{money(paid)} paid so far</p>}
      </div>
      <YearStrip months={year.months.map(({ start, status }) => ({ name: shortMonth(start), status, now: start.slice(0, 7) === month }))} />
    </Card>
  );
}

/** What the tenant can do now: follow the payment that waits, send it again, or add one. */
function PayCard({ tenancy, owner }: { tenancy: TenancyView; owner: string | null }) {
  const { details, payments, start } = tenancy;
  const { next, owed, movesIn } = details;
  const waiting = payments.find(({ status }) => status === "waiting");
  if (waiting) return <PaymentSteps entry={waiting} owner={owner} today={today()} />;

  const [newest] = payments;
  if (newest?.status === "not received") {
    return (
      <Card className="flex flex-col gap-4 pb-5">
        <div className="rounded-[15px] border-[1.5px] border-late px-4 pt-3 pb-2.5">
          <h2 className="text-[17px] leading-[23px] font-semibold text-late">Payment not received</h2>
          <p className="text-[15px] leading-5 break-words">{`Owner: "${newest.reason}"`}</p>
        </div>
        {next && <NextPayment amount={next.amount} dueOn={next.dueOn} owed={owed > 0} />}
        <ButtonLink href={`/tenant/pay?again=${newest.id}`} className="mt-auto">
          Send the payment again
        </ButtonLink>
      </Card>
    );
  }
  if (!newest) {
    return (
      <Card className="flex flex-col items-center justify-center gap-3 pt-7 pb-5 text-center">
        <span className="flex size-16 items-center justify-center rounded-[18px] bg-page text-accent">
          <RentIcon />
        </span>
        <h2 className="text-[21px] leading-7 font-semibold">No payments yet</h2>
        <p className="max-w-[300px] pb-1 text-balance text-[17px] leading-[23px] text-soft">
          {next && `Your first payment is TZS\u00a0${money(next.amount)}. `}
          {movesIn ? `Pay it before you move in on ${fullDate(movesIn)}.` : `It was due on ${fullDate(start)}.`}
        </p>
        <ButtonLink href="/tenant/pay">Add a payment</ButtonLink>
      </Card>
    );
  }
  return (
    <Card className="flex flex-col gap-4 pb-5">
      {next && <NextPayment amount={next.amount} dueOn={next.dueOn} owed={owed > 0} />}
      <p className="text-[15px] leading-5 text-pretty text-soft">Pay the owner first. Then add the payment here, and you get a receipt when the owner confirms it.</p>
      <ButtonLink href="/tenant/pay" className="mt-auto">
        Add a payment
      </ButtonLink>
    </Card>
  );
}

function NextPayment({ amount, dueOn, owed }: { amount: number; dueOn: string; owed: boolean }) {
  return (
    <div>
      <h2 className="text-base leading-[22px] text-soft">{owed ? "You owe" : "Next payment"}</h2>
      <p className={`text-[27px] leading-9 font-semibold ${owed ? "text-late" : ""}`}>TZS {money(amount)}</p>
      <p className={`text-[17px] leading-[23px] ${owed ? "font-semibold text-late" : "text-soft"}`}>{owed ? `Due since ${fullDate(dueOn)}` : `Due on ${fullDate(dueOn)}`}</p>
    </div>
  );
}

/** More payments than this, and the older ones fold into one line. */
const SHOWN = 4;

function PaymentsCard({ tenancy }: { tenancy: TenancyView }) {
  const { payments, movedOutOn, details } = tenancy;
  const { paid, total } = details.year;
  const list = (entries: TenancyView["payments"]) => <PaymentList entries={entries} href="/tenant/payments" today={today()} receipts />;
  const older = payments.length - SHOWN;
  return (
    <Card className={`flex flex-col ${movedOutOn ? "lg:col-span-3" : "sm:col-span-2 lg:col-span-3"}`}>
      <h2 className="pb-2 text-[19px] leading-[26px] font-semibold">Your payments</h2>
      <div className="border-t border-line">{list(payments.slice(0, SHOWN))}</div>
      {older > 0 && (
        <Fold words={older === 1 ? "1 older payment" : `${older} older payments`} className="-mx-1 pb-2">
          {list(payments.slice(SHOWN))}
        </Fold>
      )}
      {!movedOutOn && (
        <div className="mt-auto flex flex-col gap-2 border-t border-line pt-4 pb-2">
          <p className="flex flex-wrap justify-between gap-x-4 text-base leading-[22px]">
            <span className="text-soft">Paid for this contract year</span>
            <span className="font-semibold">
              {money(paid)} of {money(total)}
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

function ContractCard({ tenancy }: { tenancy: TenancyView }) {
  const rows = [
    { icon: "doc", title: `${fullDate(tenancy.start)} to ${fullDate(tenancy.end)}`, words: "The dates in your contract" },
    { icon: "rent", title: `${money(tenancy.rent)} a month`, words: `Paid every ${tenancy.monthsPerPayment} months` },
  ] as const;
  return (
    <Card className="lg:col-span-2">
      <h2 className="pb-2 text-[19px] leading-[26px] font-semibold">Your contract</h2>
      <ul className="divide-y divide-line border-y border-line">
        {rows.map(({ icon, title, words }) => (
          <li key={icon} className="flex items-center gap-3.5 py-3">
            <span className="text-accent">
              <Icon name={icon} />
            </span>
            <span>
              <span className="block text-balance text-[17px] leading-[23px] font-semibold">{title}</span>
              <span className="block text-[15px] leading-5 text-soft">{words}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="pt-3 pb-1 text-[15px] leading-5 text-soft">Reading the whole contract here: coming soon.</p>
    </Card>
  );
}

/** On a phone and a tablet the glass card on the photo, on a computer the wide photo with the words on it. */
function Top({ title, place, area, photo, movedOut }: { title: string; place: string; area: string | null; photo?: string; movedOut: boolean }) {
  const link = movedOut ? "See my old home" : "See my home";
  return (
    <>
      <div className="lg:hidden">
        <PhotoTop photo={photo}>
          <div className="pt-4 pb-1">
            <h1 className="font-title text-[21px] leading-[26px] font-bold break-words">{keepLastTwoTogether(title)}</h1>
            <div className="flex flex-wrap items-center justify-between gap-x-4 text-base leading-[22px]">
              <p>{place}</p>
              <Link href="/tenant/my-home" className="flex min-h-11 items-center font-semibold underline underline-offset-4">
                {link}
              </Link>
            </div>
          </div>
        </PhotoTop>
      </div>
      <header className="on-dark relative hidden h-[290px] items-end justify-between gap-6 overflow-hidden rounded-[26px] bg-bar p-6 text-white lg:flex">
        {photo && <HeroPhoto src={photo} />}
        <div className="relative min-w-0">
          <h1 className="font-title text-[32px] leading-10 font-bold break-words">{keepLastTwoTogether(title)}</h1>
          <p className="text-[19px] leading-[26px]">{[place, area].filter(Boolean).join(", ")}</p>
        </div>
        <div className="relative flex shrink-0 gap-3">
          <Link href="/tenant/my-home" className="press flex min-h-12 items-center gap-2.5 rounded-[15px] bg-white px-4 pt-0.5 text-[17px] font-semibold text-[#0f766e]">
            <Icon name="key" />
            <span className="pt-0.5">{link}</span>
          </Link>
          <ThemeButton look="photo" />
        </div>
      </header>
    </>
  );
}

export default async function MyRent({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const person = await only("tenant");
  const { saved } = await searchParams;
  const [[tenancy, ...older], home, applications] = await Promise.all([getMyTenancies(person.id), getMyHome(person.id), getMyApplications()]);
  const name = firstName(person.name);
  const news = <HomeNews has={Boolean(tenancy)} />;

  if (!tenancy) {
    return (
      <>
        {news}
        <Applied name={name} applications={applications} />
      </>
    );
  }

  const { payments, movedOutOn } = tenancy;
  // The form sends the tenant here when the first try was already saved, with other details.
  const first = payments.find(({ id }) => id === saved);
  // Someone who moved out can apply for a new home. It shows above the old one.
  const looking = movedOutOn ? applications.filter(({ moveIn, status }) => status !== "accepted" && moveIn > movedOutOn) : [];
  return (
    <>
      {news}
      <Top title={movedOutOn ? `Hello again, ${name}` : `Welcome home, ${name}`} place={homePlace(tenancy)} area={home?.area ?? null} photo={tenancy.photo} movedOut={movedOutOn !== null} />
      {first && (
        <ErrorMessage>
          {`Your first payment was already sent: TZS\u00a0${money(first.sentAmount)}, ${methodWords(first)}, paid on ${fullDate(first.paidOn)}. Your later changes were not sent.`}
          {first.status === "waiting" && " If something is wrong, ask the owner to tap \"Not received\". Then you can send it again."}
        </ErrorMessage>
      )}
      <ApplicationList title="Your applications" applications={looking} />
      <div className={`grid gap-4 sm:grid-flow-dense sm:grid-cols-2 lg:grid-cols-5 ${movedOutOn ? "items-start" : ""}`}>
        {movedOutOn ? (
          <div className="lg:col-span-2">
            <MovedOutCard tenancy={tenancy} />
          </div>
        ) : (
          <>
            <PaidUntilCard tenancy={tenancy} />
            <div className="lg:col-span-2 *:h-full">
              <PayCard tenancy={tenancy} owner={home?.owner?.name ?? null} />
            </div>
          </>
        )}
        {payments.length > 0 && <PaymentsCard tenancy={tenancy} />}
        {!movedOutOn && <ContractCard tenancy={tenancy} />}
        {older
          .filter((old) => old.payments.length)
          .map((old) => (
            <Card key={old.id} className="pb-1 sm:col-span-2 lg:col-span-5">
              <h2 className="text-[19px] leading-[26px] font-semibold">{homePlace(old)}</h2>
              <p className="text-[15px] leading-5 text-soft">{[old.movedOutOn && `You moved out on ${fullDate(old.movedOutOn)}`, old.details.owed > 0 && `TZS ${money(old.details.owed)} unpaid`].filter(Boolean).join(", ")}</p>
              <PaymentList entries={old.payments} href="/tenant/payments" today={today()} receipts />
            </Card>
          ))}
      </div>
    </>
  );
}
