import { ListSwitch } from "@/components/list-switch";
import { FindNewButton } from "@/components/find-new";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { dayAfter, meetMessage } from "@/components/owner-stay";
import { heading, Hint, Rows } from "@/components/visit-pieces";
import { nextMonths } from "@/app/tenant/words";
import type { Unit } from "@/lib/homes";
import { rentPlace } from "@/lib/payment-words";
import { monthNames } from "@/lib/moved-out";
import { costOfLeaving, meetBy, timeToMeet } from "@/lib/staying";
import type { TenancyView } from "@/lib/tenancies";
import { messages } from "@/lib/visits";
import { allSent } from "@/lib/home-words";
import { firstName, fullDate, money, shortDate } from "@/lib/words";
import { Tell } from "../../requests/pieces";

const small = "text-pretty text-[15px] leading-5 text-soft";
const body = "text-pretty text-[17px] leading-[23px]";
const day = (value: string) => fullDate(value).replaceAll(" ", "\u00a0");

type Props = { tenancy: TenancyView; phone: string; today: string };

/** What the owner can send now: a reminder, a question, or time to meet. Nothing while a payment for all of it waits. */
export function Talk({ tenancy, phone, today }: Props) {
  const { details, stay, payments } = tenancy;
  const name = firstName(tenancy.name);
  const place = rentPlace(tenancy);
  const { owed, daysLate, payBy, next } = details;
  if (!phone || !next || allSent(details)) return null;
  const chat = `Ask ${name} on WhatsApp`;

  if (stay.over) return <Tell name={name} title={`Ask ${name} first`} look="second" button={chat} message={messages.movedOut(tenancy.name, place, stay.on!)} phone={phone} />;
  if (stay.on) return owed && !payBy ? <Tell name={name} title={`Remind ${name}`} look="second" button="Remind on WhatsApp" message={messages.rentLeaving(tenancy.name, place, owed, stay.on)} phone={phone} /> : null;
  if (timeToMeet(details, stay)) {
    const leave = costOfLeaving(tenancy, details.paid, stay.latest, stay.again, today);
    return (
      <>
        <Tell name={name} title={`Time to meet ${name}`} button={chat} message={meetMessage(tenancy.name, place, { daysLate, stay }, today)} phone={phone} />
        <Card className="flex flex-col gap-3 pb-5">
          <h2 className={heading}>What you can agree on</h2>
          <div className="-my-3">
            <Rows rows={[[meetBy(stay.latest, today) ? `Leaves by ${shortDate(stay.latest)}` : "Leaves this rent month", leave.owed ? `TZS ${money(leave.owed)}` : "Nothing owed"], ["Stays, with dates to pay", `TZS ${money(owed)}`]]} />
          </div>
          <p className={small}>The app never makes anyone leave. The contract asks for 30 days&apos; written notice.</p>
        </Card>
      </>
    );
  }
  if (payBy) return <Tell name={name} title={`Remind ${name}`} look="second" button="Remind on WhatsApp" message={messages.rentNow(tenancy.name, place, owed, nextMonths(tenancy).months, payBy)} phone={phone} />;
  if (owed) {
    return (
      <>
        <Tell name={name} title={`Remind ${name}`} button="Remind on WhatsApp" message={messages.rentLate(tenancy.name, place, next.dueOn, owed)} phone={phone} />
        {!stay.answer && <Hint icon="calendar">{`No answer from ${name} yet about staying or leaving.`}</Hint>}
      </>
    );
  }
  if (stay.ask && !payments.some(({ status }) => status === "waiting")) {
    return <Tell name={name} title={`Is ${name} staying? No answer yet`} button={chat} message={messages.staying(tenancy.name, place, stay.paidUntil!)} phone={phone} />;
  }
  return null;
}

/** The home of someone who leaves can already be on the public list. */
export function FindNew({ tenancy, unit, room }: { tenancy: TenancyView; unit: Unit; room: string }) {
  const name = firstName(tenancy.name);
  const { on, over } = tenancy.stay;
  const from = day(dayAfter(on!));
  return (
    <>
      <Card className="flex flex-col gap-3 pb-5">
        {unit.on_public_list ? (
          <>
            <h2 className={heading}>Looking for a new tenant</h2>
            <p className={body}>{`${room} is on the public list, free from ${from}.`}</p>
            <ListSwitch unitId={unit.id} listed />
            <p className={small}>{`Guests can ask to visit and apply. You can accept someone after ${name} has moved out.`}</p>
          </>
        ) : (
          <>
            <h2 className={heading}>{`The home is free from ${from}`}</h2>
            <p className={body}>Put it on the public list now, so guests can already ask to visit.</p>
            <FindNewButton key="list" unitId={unit.id} />
          </>
        )}
      </Card>
      {!over && unit.on_public_list && <Hint icon="home">{`${name} still lives there. Ask ${name} before you accept a visit.`}</Hint>}
    </>
  );
}

/** When "Moved out" can be marked, and what the last day costs. */
export function WhenLeft({ tenancy, today }: { tenancy: TenancyView; today: string }) {
  const name = firstName(tenancy.name);
  const { stay, details, id } = tenancy;
  const on = stay.on!;
  const cost = costOfLeaving(tenancy, details.paid, on, stay.fullRent, today);
  const can = on <= today;
  return (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>{can ? `Has ${name} left?` : `When ${name} has left`}</h2>
      {cost.lost > 0 && (
        <div className="-my-3">
          <Rows rows={[...(cost.loses ? [["Paid, but not used", monthNames(cost.loses)] satisfies [string, string]] : []), ["Not refunded", `TZS ${money(cost.lost)}`]]} />
        </div>
      )}
      {can ? (
        <>
          <p className={small}>{`Only tap this after ${name} has really moved out. If ${name} still lives there, ${name} can choose a new day or tap "I am staying".`}</p>
          <ButtonLink look={stay.over ? undefined : "second"} href={`/owner/tenants/${id}/moved-out`}>{`${name} moved out`}</ButtonLink>
        </>
      ) : (
        <p className={small}>{`You can mark "Moved out" from ${day(on)}. If ${name} leaves sooner, ${name} changes the day in the app.`}</p>
      )}
    </Card>
  );
}
