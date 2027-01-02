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
import type { Words } from "@/lib/speak";
import { costOfLeaving, meetBy, timeToMeet } from "@/lib/staying";
import type { TenancyView } from "@/lib/tenancies";
import { messagesIn } from "@/lib/visits";
import { allSent } from "@/lib/home-words";
import { firstName, money } from "@/lib/words";
import { Tell } from "../../requests/pieces";

const small = "text-pretty text-[15px] leading-5 text-soft";
const body = "text-pretty text-[17px] leading-[23px]";
const day = (value: string, { fullDate }: Words) => fullDate(value).replaceAll(" ", "\u00a0");

type Props = { words: Words; tenancy: TenancyView; phone: string; today: string };

/** What the owner can send now: a reminder, a question, or time to meet. Nothing while a payment for all of it waits. */
export function Talk({ tenancy, phone, today, words }: Props) {
  const { t, shortDate } = words;
  const say = t.talk;
  const messages = messagesIn(words);
  const { details, stay, payments } = tenancy;
  const name = firstName(tenancy.name);
  const place = rentPlace(tenancy, words);
  const { owed, daysLate, payBy, next } = details;
  if (!phone || !next || allSent(details)) return null;
  const chat = say.onWhatsApp(name);

  if (stay.over) return <Tell words={words} name={name} title={say.askFirst(name)} look="second" button={chat} message={messages.movedOut(tenancy.name, place, stay.on!)} phone={phone} />;
  if (stay.on) return owed && !payBy ? <Tell words={words} name={name} title={say.remind(name)} look="second" button={say.remindOnWhatsApp} message={messages.rentLeaving(tenancy.name, place, owed, stay.on)} phone={phone} /> : null;
  if (timeToMeet(details, stay)) {
    const leave = costOfLeaving(tenancy, details.paid, stay.latest, stay.again, today);
    return (
      <>
        <Tell words={words} name={name} title={t.stayNews.meet(name)} button={chat} message={meetMessage(tenancy.name, place, { daysLate, stay }, today, words)} phone={phone} />
        <Card className="flex flex-col gap-3 pb-5">
          <h2 className={heading}>{say.agree}</h2>
          <div className="-my-3">
            <Rows rows={[[meetBy(stay.latest, today) ? say.leavesBy(shortDate(stay.latest)) : say.leavesMonth, leave.owed ? `TZS ${money(leave.owed)}` : t.ownerTenant.nothingOwed], [say.stays, `TZS ${money(owed)}`]]} />
          </div>
          <p className={small}>{say.never}</p>
        </Card>
      </>
    );
  }
  if (payBy) return <Tell words={words} name={name} title={say.remind(name)} look="second" button={say.remindOnWhatsApp} message={messages.rentNow(tenancy.name, place, owed, nextMonths(tenancy, words).months, payBy)} phone={phone} />;
  if (owed) {
    return (
      <>
        <Tell words={words} name={name} title={say.remind(name)} button={say.remindOnWhatsApp} message={messages.rentLate(tenancy.name, place, next.dueOn, owed)} phone={phone} />
        {!stay.answer && <Hint icon="calendar">{say.noAnswer(name)}</Hint>}
      </>
    );
  }
  if (stay.ask && !payments.some(({ status }) => status === "waiting")) {
    return <Tell words={words} name={name} title={say.isStaying(name)} button={chat} message={messages.staying(tenancy.name, place, stay.paidUntil!)} phone={phone} />;
  }
  return null;
}

/** The home of someone who leaves can already be on the public list. */
export function FindNew({ tenancy, unit, room, words }: { tenancy: TenancyView; unit: Unit; room: string; words: Words }) {
  const { talk: say } = words.t;
  const name = firstName(tenancy.name);
  const { on, over } = tenancy.stay;
  const from = day(dayAfter(on!), words);
  return (
    <>
      <Card className="flex flex-col gap-3 pb-5">
        {unit.on_public_list ? (
          <>
            <h2 className={heading}>{say.looking}</h2>
            <p className={body}>{say.onList(room, from)}</p>
            <ListSwitch unitId={unit.id} listed />
            <p className={small}>{say.canAsk(name)}</p>
          </>
        ) : (
          <>
            <h2 className={heading}>{say.freeFrom(from)}</h2>
            <p className={body}>{say.putOnList}</p>
            <FindNewButton key="list" unitId={unit.id} />
          </>
        )}
      </Card>
      {!over && unit.on_public_list && <Hint icon="home">{say.stillLives(name)}</Hint>}
    </>
  );
}

/** When "Moved out" can be marked, and what the last day costs. */
export function WhenLeft({ tenancy, today, words }: { tenancy: TenancyView; today: string; words: Words }) {
  const { t } = words;
  const say = t.talk;
  const name = firstName(tenancy.name);
  const { stay, details, id } = tenancy;
  const on = stay.on!;
  const cost = costOfLeaving(tenancy, details.paid, on, stay.fullRent, today);
  const can = on <= today;
  return (
    <Card className="flex flex-col gap-3 pb-5">
      <h2 className={heading}>{can ? t.ownerTenant.hasLeft(name) : say.whenLeft(name)}</h2>
      {cost.lost > 0 && (
        <div className="-my-3">
          <Rows rows={[...(cost.loses ? [[t.leave.notUsed, monthNames(cost.loses, words)] satisfies [string, string]] : []), [t.leave.notRefunded, `TZS ${money(cost.lost)}`]]} />
        </div>
      )}
      {can ? (
        <>
          <p className={small}>{say.onlyAfter(name)}</p>
          <ButtonLink look={stay.over ? undefined : "second"} href={`/owner/tenants/${id}/moved-out`}>{t.stayNews.movedOut(name)}</ButtonLink>
        </>
      ) : (
        <p className={small}>{say.markFrom(day(on, words), name)}</p>
      )}
    </Card>
  );
}
