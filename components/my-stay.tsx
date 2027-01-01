import { nextMonths } from "@/app/tenant/words";
import { getWords } from "@/lib/get-words";
import { allSent } from "@/lib/home-words";
import { monthNames, partPaid } from "@/lib/moved-out";
import { reasonWords } from "@/lib/payment";
import { whatsAppLink } from "@/lib/phone";
import { homePlace } from "@/lib/payment-words";
import { costOfLeaving, lostIfConfirmed, meetBy } from "@/lib/staying";
import type { TenancyView } from "@/lib/tenancies";
import { money } from "@/lib/words";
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
const whole = (day: string) => day.replaceAll(" ", "\u00a0");
const tzs = (amount: number) => `TZS\u00a0${money(amount)}`;
const box = "flex flex-col gap-3 pb-5";

async function LeaveLink({ words }: { words?: string }) {
  const { t } = await getWords();
  return (
    <ButtonLink look="second" href="/tenant/leave">
      {words ?? t.myRent.leave}
    </ButtonLink>
  );
}
const payHref = ({ payments: [newest] }: TenancyView) => (newest?.status === "not received" ? `/tenant/pay?again=${newest.id}` : "/tenant/pay");
async function PayLink({ tenancy, look }: { tenancy: TenancyView; look?: "second" }) {
  const { t } = await getWords();
  return (
    <ButtonLink look={look} href={payHref(tenancy)}>
      {tenancy.payments[0]?.status === "not received" ? t.myRent.sendAgain : t.myRent.add}
    </ButtonLink>
  );
}

/** The owner said "Not received" to the newest payment, and why. */
export async function NotReceived({ tenancy }: { tenancy: TenancyView }) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { stay: say } = t;
  const [newest] = tenancy.payments;
  if (newest?.status !== "not received") return null;
  return (
    <div className="rounded-[15px] border-[1.5px] border-late px-4 pt-3 pb-2.5">
      <h3 className="text-[17px] leading-[23px] font-semibold text-late">{say.notReceived}</h3>
      <p className="text-[15px] leading-5 break-words">{say.ownerSaid(reasonWords(newest.reason ?? "", words))}</p>
    </div>
  );
}

/** After a part of the payment came in. */
export async function PartWords({ tenancy }: { tenancy: TenancyView }) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { stay: say } = t;
  const part = partPaid(tenancy, tenancy.details);
  if (!part) return null;
  return <p className={body} data-part>{say.part(tzs(part.got), tzs(part.period), fullDate(part.from), fullDate(part.to))}</p>;
}

export async function QuestionCard({ tenancy, owner }: Props) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { stay: say } = t;
  return (
    <Card className={box}>
      <h2 className={heading}>{say.question}</h2>
      <p className={body}>{say.paidUntil(whole(fullDate(tenancy.stay.paidUntil!)), owner)}</p>
      <StayButton tenancyId={tenancy.id} />
      <LeaveLink />
      <p className={small}>{say.canSee(owner)}</p>
    </Card>
  );
}

/** After "I am staying": what comes next. */
export async function StayingCard({ tenancy }: { tenancy: TenancyView }) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { stay: say } = t;
  const { next } = tenancy.details;
  return (
    <Card className={box}>
      <h2 className={heading}>{say.staying}</h2>
      <p className={body}>{say.nextRent(tzs(next!.amount), nextMonths(tenancy, words).months, whole(fullDate(next!.dueOn)))}</p>
      <PartWords tenancy={tenancy} />
      <PayLink tenancy={tenancy} />
      <LeaveLink />
    </Card>
  );
}

export async function LeavingCard({ tenancy, owner, today }: Props) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { stay: say } = t;
  const { stay, details, monthsPerPayment: months } = tenancy;
  const on = stay.on!;
  const cost = costOfLeaving(tenancy, details.paid, on, stay.fullRent, today);
  const late = today > (stay.paidUntil ?? "") || on > (stay.paidUntil ?? "");
  const lost = cost.lost ? (cost.loses ? say.lostFor(tzs(cost.lost), monthNames(cost.loses, words)) : say.lost(tzs(cost.lost))) : "";
  const sent = allSent(details);
  const loses = stay.over ? 0 : lostIfConfirmed(tenancy, details.paid, details.toConfirm, on);
  // A payment that waits: sent after this answer it means staying, sent before it the money can be lost.
  const waits = stay.staysIfConfirmed ? say.sentLater(tzs(details.toConfirm), owner)
    : loses > 0 ? say.sentBefore(tzs(details.toConfirm), owner, tzs(loses)) : "";
  const pay = !details.owed || sent ? "" : stay.over ? say.owedAgain(months, tzs(details.owed)) : cost.owes ? say.stillPayFor(tzs(details.owed), monthNames(cost.owes, words)) : say.stillPay(tzs(details.owed));
  const question = [say.sure(homePlace(tenancy, words)), late && say.sureLate(months)].filter(Boolean).join(" ");
  return (
    <Card className={box}>
      <div>
        <h2 className="text-base leading-[22px] text-soft">{stay.over ? say.lastDayWas : say.leaveOn}</h2>
        <p className={big}>{fullDate(on)}</p>
        <p className="text-pretty text-base leading-[22px] text-soft">{[stay.over ? "" : say.knows(owner), pay, stay.over ? "" : lost].filter(Boolean).join(" ")}</p>
      </div>
      {waits && <p className={body} data-waits>{waits}</p>}
      <NotReceived tenancy={tenancy} />
      {details.owed > 0 && !details.toConfirm && <PayLink tenancy={tenancy} />}
      <div className="flex flex-col gap-3">
        <LeaveLink words={say.changeDay} />
        <StayButton look="second" tenancyId={tenancy.id} question={question} />
      </div>
      <p className={small}>{stay.over ? say.over(owner) : say.mayShow(owner)}</p>
    </Card>
  );
}

/** The first 3 days after the paid time: calm, not late. */
export async function DueCard({ tenancy }: { tenancy: TenancyView }) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { stay: say } = t;
  const { details } = tenancy;
  return (
    <Card className={box}>
      <div>
        <h2 className="text-base leading-[22px] text-soft">{say.due}</h2>
        <p className={big}>{`TZS ${money(details.owed)}`}</p>
        <p className="text-[17px] leading-[23px] font-semibold text-accent">{say.payBy(fullDate(details.payBy!))}</p>
      </div>
      <NotReceived tenancy={tenancy} />
      <PartWords tenancy={tenancy} />
      <p className={small}>{say.dueFor(nextMonths(tenancy, words).months)}</p>
      <PayLink tenancy={tenancy} />
      <LeaveLink />
    </Card>
  );
}

/** From 20 days late. Kind words, and never a day that sounds like "leave tomorrow". */
export async function MeetCard({ tenancy, owner, phone, today }: Props & { phone: string | null }) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { stay: say } = t;
  const { details, stay } = tenancy;
  const by = meetBy(stay.latest, today);
  return (
    <Card className={box}>
      <h2 className={heading}>{say.talk(owner)}</h2>
      <p className={body}>
        {by ? say.meetLeave(details.daysLate, whole(fullDate(by))) : say.meet(details.daysLate)}
      </p>
      <PartWords tenancy={tenancy} />
      <NotReceived tenancy={tenancy} />
      {phone && (
        <ButtonLink href={whatsAppLink(phone)} target="_blank" rel="noopener noreferrer" className="[&>svg]:-mt-1">
          <Icon name="chat" /> {say.write(owner)}
        </ButtonLink>
      )}
      <div className="flex flex-col gap-3">
        <PayLink look="second" tenancy={tenancy} />
        <LeaveLink />
      </div>
      <p className={small}>{say.notice(owner)}</p>
    </Card>
  );
}
