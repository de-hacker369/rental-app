import { nextMonths } from "@/app/tenant/words";
import { allSent, lateWords } from "@/lib/home-words";
import { monthNames, partPaid } from "@/lib/moved-out";
import { whatsAppLink } from "@/lib/phone";
import { homePlace } from "@/lib/payment-words";
import { costOfLeaving, lostIfConfirmed, meetBy } from "@/lib/staying";
import type { TenancyView } from "@/lib/tenancies";
import { fullDate, money } from "@/lib/words";
import { ButtonLink } from "./button";
import { Card } from "./cards";
import { Icon } from "./icons";
import { StayButton } from "./stay-forms";
import { heading } from "./visit-pieces";

// The first card on My rent: staying or leaving, the 3 days to pay, or time to meet.

type Props = { tenancy: TenancyView; owner: string; today: string };
const body = "text-pretty text-[17px] leading-[23px]";
const small = "text-pretty text-[15px] leading-5 text-soft";
const big = "text-[27px] leading-9 font-semibold";
const day = (value: string) => fullDate(value).replaceAll(" ", "\u00a0");
const tzs = (amount: number) => `TZS\u00a0${money(amount)}`;
const box = "flex flex-col gap-3 pb-5";

const LeaveLink = ({ words = "I want to leave" }: { words?: string }) => (
  <ButtonLink look="second" href="/tenant/leave">
    {words}
  </ButtonLink>
);
const payHref = ({ payments: [newest] }: TenancyView) => (newest?.status === "not received" ? `/tenant/pay?again=${newest.id}` : "/tenant/pay");
const PayLink = ({ tenancy, look }: { tenancy: TenancyView; look?: "second" }) => (
  <ButtonLink look={look} href={payHref(tenancy)}>
    {tenancy.payments[0]?.status === "not received" ? "Send the payment again" : "Add a payment"}
  </ButtonLink>
);

/** The owner said "Not received" to the newest payment, and why. */
export function NotReceived({ tenancy }: { tenancy: TenancyView }) {
  const [newest] = tenancy.payments;
  if (newest?.status !== "not received") return null;
  return (
    <div className="rounded-[15px] border-[1.5px] border-late px-4 pt-3 pb-2.5">
      <h3 className="text-[17px] leading-[23px] font-semibold text-late">Payment not received</h3>
      <p className="text-[15px] leading-5 break-words">{`Owner: "${newest.reason}"`}</p>
    </div>
  );
}

/** After a part of the payment came in. */
export function PartWords({ tenancy }: { tenancy: TenancyView }) {
  const part = partPaid(tenancy, tenancy.details);
  if (!part) return null;
  return <p className={body} data-part>{`You paid ${tzs(part.got)} of the ${tzs(part.period)} for ${fullDate(part.from)} to ${fullDate(part.to)}.`}</p>;
}

export function QuestionCard({ tenancy, owner }: Props) {
  return (
    <Card className={box}>
      <h2 className={heading}>Are you staying or leaving?</h2>
      <p className={body}>{`Your rent is paid until ${day(tenancy.stay.paidUntil!)}. Tell ${owner} what you want to do after that.`}</p>
      <StayButton tenancyId={tenancy.id} />
      <LeaveLink />
      <p className={small}>{`${owner} can see your answer. You can change it later.`}</p>
    </Card>
  );
}

/** After "I am staying": what comes next. */
export function StayingCard({ tenancy }: { tenancy: TenancyView }) {
  const { next } = tenancy.details;
  return (
    <Card className={box}>
      <h2 className={heading}>You are staying</h2>
      <p className={body}>{`Your next rent is ${tzs(next!.amount)} for ${nextMonths(tenancy).months}. It is due on ${day(next!.dueOn)}.`}</p>
      <PartWords tenancy={tenancy} />
      <PayLink tenancy={tenancy} />
      <LeaveLink />
    </Card>
  );
}

export function LeavingCard({ tenancy, owner, today }: Props) {
  const { stay, details, monthsPerPayment: months } = tenancy;
  const on = stay.on!;
  const cost = costOfLeaving(tenancy, details.paid, on, stay.fullRent, today);
  const late = today > (stay.paidUntil ?? "") || on > (stay.paidUntil ?? "");
  const lost = cost.lost ? `${tzs(cost.lost)}${cost.loses ? ` for ${monthNames(cost.loses)}` : ""} is not refunded.` : "";
  const sent = allSent(details);
  const loses = stay.over ? 0 : lostIfConfirmed(tenancy, details.paid, details.toConfirm, on);
  // A payment that waits: sent after this answer it means staying, sent before it the money can be lost.
  const waits = stay.staysIfConfirmed ? `You sent ${tzs(details.toConfirm)} for the time after that day. When ${owner} confirms it, you are staying.`
    : loses > 0 ? `${owner} has not answered your payment of ${tzs(details.toConfirm)} yet. If ${owner} confirms it, ${tzs(loses)} is not refunded.` : "";
  const pay = !details.owed || sent ? "" : stay.over ? `The ${months} months are owed again: ${tzs(details.owed)}.` : `You still pay ${tzs(details.owed)}${cost.owes ? ` for ${monthNames(cost.owes)}` : ""}.`;
  const question = `You stay in ${homePlace(tenancy)}, and the rent goes on. The home leaves the public list, and people who asked to visit read that it is not free.${
    late ? ` All ${months} months are owed again. If you choose to leave again before you paid them, they stay owed while you live here.` : ""
  }`;
  return (
    <Card className={box}>
      <div>
        <h2 className="text-base leading-[22px] text-soft">{stay.over ? "Your last day was" : "You leave on"}</h2>
        <p className={big}>{fullDate(on)}</p>
        <p className="text-pretty text-base leading-[22px] text-soft">{[stay.over ? "" : `${owner} knows.`, pay, stay.over ? "" : lost].filter(Boolean).join(" ")}</p>
      </div>
      {waits && <p className={body} data-waits>{waits}</p>}
      <NotReceived tenancy={tenancy} />
      {details.owed > 0 && !details.toConfirm && <PayLink tenancy={tenancy} />}
      <div className="flex flex-col gap-3">
        <LeaveLink words="Change the day" />
        <StayButton look="second" tenancyId={tenancy.id} question={question} />
      </div>
      <p className={small}>{stay.over ? `If you still live here, choose a new day or tap "I am staying". If you have left, ${owner} marks "Moved out".` : `${owner} may ask to show the home to visitors before you leave.`}</p>
    </Card>
  );
}

/** The first 3 days after the paid time: calm, not late. */
export function DueCard({ tenancy }: { tenancy: TenancyView }) {
  const { details } = tenancy;
  return (
    <Card className={box}>
      <div>
        <h2 className="text-base leading-[22px] text-soft">Your rent is due</h2>
        <p className={big}>{`TZS ${money(details.owed)}`}</p>
        <p className="text-[17px] leading-[23px] font-semibold text-accent">{`Pay by ${fullDate(details.payBy!)}`}</p>
      </div>
      <NotReceived tenancy={tenancy} />
      <PartWords tenancy={tenancy} />
      <p className={small}>{`For ${nextMonths(tenancy).months}. Pay the owner first. Then add the payment here.`}</p>
      <PayLink tenancy={tenancy} />
      <LeaveLink />
    </Card>
  );
}

/** From 20 days late. Kind words, and never a day that sounds like "leave tomorrow". */
export function MeetCard({ tenancy, owner, phone, today }: Props & { phone: string | null }) {
  const { details, stay } = tenancy;
  const by = meetBy(stay.latest, today);
  return (
    <Card className={box}>
      <h2 className={heading}>{`Please talk to ${owner}`}</h2>
      <p className={body}>
        {`Your rent is ${lateWords(details.daysLate)}. It is good to meet and agree together. ${by ? `You can leave by ${day(by)}, or stay and agree on dates to pay.` : "You can stay and agree on dates to pay, or agree on a day to leave."}`}
      </p>
      <PartWords tenancy={tenancy} />
      <NotReceived tenancy={tenancy} />
      {phone && (
        <ButtonLink href={whatsAppLink(phone)} target="_blank" rel="noopener noreferrer" className="[&>svg]:-mt-1">
          <Icon name="chat" /> {`Write to ${owner}`}
        </ButtonLink>
      )}
      <div className="flex flex-col gap-3">
        <PayLink look="second" tenancy={tenancy} />
        <LeaveLink />
      </div>
      <p className={small}>{`${owner} cannot ask you to leave without 30 days' written notice. It is in your contract.`}</p>
    </Card>
  );
}
