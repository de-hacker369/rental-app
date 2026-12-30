import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { Card, PhotoTop } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { RentIcon } from "@/components/icons";
import { MonthLegend, MonthStrip } from "@/components/month-strip";
import { keepLastTwoTogether, PageTitle } from "@/components/page-title";
import { PaymentList } from "@/components/payment-pieces";
import { lateWords } from "@/lib/home-words";
import { homePlace, methodWords } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { getMyTenancies, type TenancyView } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { count, firstName, fullDate, money, shortMonth } from "@/lib/words";

export const metadata: Metadata = { title: "My rent" };

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[15px] leading-5 text-soft">{label}</dt>
      <dd className="text-[17px] leading-6 font-semibold">{value}</dd>
    </div>
  );
}

function RentCard({ tenancy }: { tenancy: TenancyView }) {
  const { details, payments, movedOutOn, moveOutReason } = tenancy;
  const { paidUntil, owed, daysLate, daysLeft, partPaid, next, movesIn, paid } = details;
  const [newest] = payments;
  const waiting = payments.some(({ status }) => status === "waiting");

  if (movedOutOn) {
    return (
      <Card className="flex flex-col gap-3">
        <div>
          <h2 className="text-base leading-[22px] text-soft">You moved out on</h2>
          <p className="text-[27px] leading-9 font-semibold">{fullDate(movedOutOn)}</p>
          {moveOutReason && <p className="text-[15px] leading-5 text-soft">{`Owner: "${moveOutReason}"`}</p>}
        </div>
        <dl className="grid grid-cols-[1fr_auto] gap-4 border-t border-line pt-3">
          <Fact label="Unpaid rent" value={owed ? `TZS ${money(owed)}` : "Nothing"} />
          {paidUntil && <Fact label="Paid until" value={fullDate(paidUntil)} />}
        </dl>
      </Card>
    );
  }

  const news = daysLate ? lateWords(daysLate) : owed ? (partPaid ? "Part paid" : "Owed now") : paidUntil ? (daysLeft ? `${count(daysLeft, "day")} left` : "Last day today") : "";
  return (
    <Card className="flex flex-col gap-3">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 text-base leading-[22px]">
          <h2 className="text-soft">{paidUntil ? "Your rent is paid until" : movesIn ? "You move in on" : "Your rent started on"}</h2>
          {news && <p className={`font-semibold ${owed ? "text-late" : "text-accent"}`}>{news}</p>}
        </div>
        <p className="text-[27px] leading-9 font-semibold">{fullDate(paidUntil ?? movesIn ?? tenancy.start)}</p>
        {!paidUntil && paid > 0 && <p className="text-[15px] leading-5 text-soft">{money(paid)} paid so far</p>}
      </div>
      {next && (
        <dl className="grid grid-cols-[1fr_auto] gap-4 border-t border-line pt-3">
          <Fact label={owed ? "You owe" : "Next payment"} value={`TZS ${money(next.amount)}`} />
          <Fact label={owed ? "Due since" : "Due on"} value={fullDate(next.dueOn)} />
        </dl>
      )}
      {waiting ? (
        <p className="flex min-h-[54px] items-center justify-center rounded-[15px] bg-page px-4 pt-1 text-center text-base leading-[22px] font-medium">Payment sent, waiting for the owner</p>
      ) : newest?.status === "not received" ? (
        <>
          <div className="rounded-[15px] border-[1.5px] border-late px-4 pt-3 pb-2.5">
            <h3 className="text-base leading-[22px] font-semibold text-late">Payment not received</h3>
            <p className="text-[15px] leading-5 break-words">{`Owner: "${newest.reason}"`}</p>
          </div>
          <ButtonLink href={`/tenant/pay?again=${newest.id}`}>Send the payment again</ButtonLink>
        </>
      ) : (
        <ButtonLink href="/tenant/pay">Add a payment</ButtonLink>
      )}
    </Card>
  );
}

function NoPayments({ tenancy }: { tenancy: TenancyView }) {
  const { next, movesIn } = tenancy.details;
  return (
    <Card className="flex flex-col items-center gap-3 pt-7 text-center">
      <span className="flex size-16 items-center justify-center rounded-[18px] bg-page text-accent">
        <RentIcon />
      </span>
      <h2 className="text-[21px] leading-7 font-semibold">No payments yet</h2>
      <p className="max-w-[300px] pb-1 text-balance text-[17px] leading-[23px] text-soft">
        {next && `Your first payment is TZS\u00a0${money(next.amount)}. `}
        {movesIn ? `Pay it before you move in on ${fullDate(movesIn)}.` : `It was due on ${fullDate(tenancy.start)}.`}
      </p>
      <ButtonLink href="/tenant/pay">Add a payment</ButtonLink>
    </Card>
  );
}

export default async function MyRent({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const person = await only("tenant");
  const { saved } = await searchParams;
  const [tenancy, ...older] = await getMyTenancies(person.id);
  const name = firstName(person.name);

  if (!tenancy) {
    return (
      <>
        <PageTitle title={`Welcome, ${name}`}>You have no home here yet</PageTitle>
        <Card>
          <p className="text-[17px] leading-[23px]">When an owner gives you a home, your rent, payments and receipts show here.</p>
        </Card>
      </>
    );
  }

  const { payments, movedOutOn, details } = tenancy;
  // The form sends the tenant here when the first try was already saved, with other details.
  const first = payments.find(({ id }) => id === saved);
  return (
    <>
      <PhotoTop photo={tenancy.photo}>
        <div className="flex flex-col gap-1.5 pt-4 pb-3">
          <h1 className="font-title text-[21px] leading-[26px] font-bold break-words">{keepLastTwoTogether(movedOutOn ? `Hello again, ${name}` : `Welcome home, ${name}`)}</h1>
          <p className="text-base leading-[22px]">{homePlace(tenancy)}</p>
        </div>
      </PhotoTop>
      {first && (
        <ErrorMessage>
          {`Your first payment was already sent: TZS\u00a0${money(first.sentAmount)}, ${methodWords(first)}, paid on ${fullDate(first.paidOn)}. Your later changes were not sent.`}
          {first.status === "waiting" && " If something is wrong, ask the owner to tap \"Not received\". Then you can send it again."}
        </ErrorMessage>
      )}
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {!payments.length && !movedOutOn ? <NoPayments tenancy={tenancy} /> : <RentCard tenancy={tenancy} />}
        {payments.length > 0 && (
          <Card className="flex flex-col gap-2 pb-1">
            <h2 className="text-[19px] leading-[26px] font-semibold">Your payments</h2>
            {!movedOutOn && <MonthStrip months={details.months.map(({ start, status }) => ({ name: shortMonth(start), status }))} />}
            <PaymentList entries={payments} href="/tenant/payments" today={today()} receipts />
          </Card>
        )}
        {older
          .filter((old) => old.payments.length)
          .map((old) => (
            <Card key={old.id} className="pb-1">
              <h2 className="text-[19px] leading-[26px] font-semibold">{homePlace(old)}</h2>
              <p className="text-[15px] leading-5 text-soft">{[old.movedOutOn && `You moved out on ${fullDate(old.movedOutOn)}`, old.details.owed > 0 && `TZS ${money(old.details.owed)} unpaid`].filter(Boolean).join(", ")}</p>
              <PaymentList entries={old.payments} href="/tenant/payments" today={today()} receipts />
            </Card>
          ))}
      </div>
      {payments.length > 0 && !movedOutOn && (
        <div className="px-1">
          <MonthLegend />
        </div>
      )}
    </>
  );
}
