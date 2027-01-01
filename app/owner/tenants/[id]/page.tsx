import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { Icon } from "@/components/icons";
import { ListSwitch } from "@/components/list-switch";
import { MonthLegend, MonthStrip } from "@/components/month-strip";
import { UndoButton } from "@/components/moved-out-forms";
import { PageTitle } from "@/components/page-title";
import { PaymentToAnswer } from "@/components/payment-answer";
import { PaymentList } from "@/components/payment-pieces";
import { SavedNote } from "@/components/saved-note";
import { TopRow } from "@/components/top-row";
import { UndoneNews } from "@/components/undone-news";
import { heading, Hint } from "@/components/visit-pieces";
import { allSent, isLate, lateWords, paidUntilWords } from "@/lib/home-words";
import { getHomes } from "@/lib/homes";
import { isLostOut, isNews, lostOutWords, owedAgain, owedMonths, partPaid, undoUntil } from "@/lib/moved-out";
import { isId } from "@/lib/payment";
import { homePlace, methodWords, roomWords } from "@/lib/payment-words";
import { getPhone, only } from "@/lib/person";
import { getSentAway } from "@/lib/requests";
import { canCancel, isEmpty } from "@/lib/signing";
import { staysAfter, timeToMeet } from "@/lib/staying";
import { getAfterMovingOut, getTenancy, isCancelled, type TenancyView } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName, fullDate, money, shortMonth } from "@/lib/words";
import { CancelBox } from "../../requests/pieces";
import { FindNew, Talk, WhenLeft } from "./stay";

export const metadata: Metadata = { title: "Payments" };

const small = "text-pretty text-[15px] leading-5 text-soft";

const Payments = async ({ payments }: Pick<TenancyView, "payments">) => (
  <Card className="pb-1">
    <h2 className="pb-1 text-[19px] leading-[26px] font-semibold">{payments.length ? "All payments" : "No payments yet"}</h2>
    <PaymentList entries={payments} href="/owner/payments" today={await today()} receipts={false} />
  </Card>
);

/** After an undo, or when a tenant who was leaving stays: people who asked for this home read that the tenant stays. The owner can also send them a message. */
async function SentAway({ homeId, room }: { homeId: string; room: string }) {
  const people = await getSentAway(homeId);
  if (!people.length) return null;
  return (
    <Card className="pb-2">
      <h2 className={heading}>{`Tell who asked for ${room}`}</h2>
      <p className={`pb-2 ${small}`}>Their page already says that the tenant is staying. A message is ready for each of them.</p>
      <ul className="divide-y divide-line border-t border-line">
        {people.map(({ id, name, href }) => (
          <li key={id}>
            <Link href={href} className="press flex min-h-12 items-center justify-between gap-4 py-2 text-[17px] leading-[23px] font-semibold wrap-anywhere">
              {name}
              <span className="shrink-0 text-accent">
                <Icon name="next" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

type PageProps = { tenancy: TenancyView; name: string; room: string };

/** Someone who left: the empty home, undo, and the rent that is still owed. */
async function Left({ tenancy, name, room, ownerId }: PageProps & { ownerId: string }) {
  const { id, homeId, unitId, markedOn, details, payments } = tenancy;
  const [after, homes] = await Promise.all([getAfterMovingOut(id), markedOn && homeId ? getHomes(ownerId, homeId) : []]);
  const unit = homes[0]?.units.find((one) => one.id === unitId);
  const again = owedAgain(tenancy, details.paid, await today());
  const why = { late: "The 7 days to undo this are over.", taken: `${room} went to someone else, so this cannot be undone.`, "has home": `${name} has another home now, so this cannot be undone.` };
  const state = after?.undo;
  return (
    <>
      <div className="flex flex-col gap-4">
        {unit && isEmpty(unit) && (
          <Card className="flex flex-col gap-3 pb-5">
            <h2 className={heading}>{room} is empty</h2>
            <ListSwitch unitId={unit.id} listed={unit.on_public_list} />
          </Card>
        )}
        {markedOn && state === "yes" && (
          <Card className="flex flex-col gap-3 pb-5">
            <h2 className={heading}>Was this a mistake?</h2>
            <p className={small}>{`You can undo it until ${fullDate(undoUntil(markedOn))}, if nobody new gets ${room}. ${room} then leaves the public list, and ${name} sees that you undid it.`}</p>
            <UndoButton
              tenancyId={id}
              question={
                again.owed
                  ? `${name} lives in ${room} again, and rent counts again from ${fullDate(again.from)}. ${name} then owes TZS\u00a0${money(again.owed)}.`
                  : `${name} lives in ${room} again, and rent counts again.`
              }
            />
          </Card>
        )}
        {markedOn && (state === "late" || state === "taken" || state === "has home") && <p className={`px-1 ${small}`}>{why[state]}</p>}
      </div>
      <div className="flex flex-col gap-4">
        <Card className={`flex flex-col gap-3 ${details.owed ? "pb-5" : ""}`}>
          <div>
            <h2 className={`text-[21px] leading-7 font-semibold ${details.owed ? "text-late" : ""}`}>{details.owed ? `Owes TZS ${money(details.owed)}` : "Nothing owed"}</h2>
            <p className="text-base leading-[22px] text-soft">{details.owed ? `For ${owedMonths(tenancy, details.paid, details.owed)}` : paidUntilWords(details)}</p>
          </div>
          {details.owed > 0 && (
            <ButtonLink look="second" href={`/owner/tenants/${id}/old-rent`}>
              Record old rent
            </ButtonLink>
          )}
        </Card>
        <Payments payments={payments} />
      </div>
    </>
  );
}

async function LivesThere({ tenancy, name, room, ownerId }: PageProps & { ownerId: string }) {
  const { id, details, payments, undone, homeId, unitId, stay } = tenancy;
  const now = await today();
  const waiting = payments.find(({ status }) => status === "waiting");
  const [phone, homes] = await Promise.all([getPhone(tenancy.tenantId), stay.on && homeId ? getHomes(ownerId, homeId) : []]);
  const unit = homes[0]?.units.find((one) => one.id === unitId);
  const part = partPaid(tenancy, details);
  const pink = isLate(details);
  const title = !details.owed ? "Nothing owed" : allSent(details) ? `TZS ${money(details.toConfirm)} to confirm` : details.payBy ? `TZS ${money(details.owed)} is due` : `Owes TZS ${money(details.owed)}`;
  const state = details.payBy ? `${name} can pay until ${fullDate(details.payBy)}` : details.daysLate > 0 && lateWords(details.daysLate);
  return (
    <>
      <div className="flex flex-col gap-4">
        {waiting && <PaymentToAnswer stays={staysAfter(tenancy.stay)} id={waiting.id} tenant={tenancy.name} amount={waiting.amount} words={methodWords(waiting)} hasPhoto={waiting.hasPhoto} />}
        <Card className="flex flex-col gap-3">
          <div>
            <h2 className={`text-[21px] leading-7 font-semibold ${pink ? "text-late" : ""}`}>{title}</h2>
            <p className="text-pretty text-base leading-[22px] text-soft">{[paidUntilWords(details), state].filter(Boolean).join(details.payBy ? ". " : ", ")}</p>
            {part && <p className="pt-1.5 text-pretty text-[17px] leading-[23px]" data-part>{`${name} paid TZS\u00a0${money(part.got)} of the TZS\u00a0${money(part.period)} for ${fullDate(part.from)} to ${fullDate(part.to)}.`}</p>}
          </div>
          <MonthStrip months={details.months.map(({ start, status }) => ({ name: shortMonth(start), status }))} />
          <MonthLegend due={details.months.some(({ status }) => status === "due")} />
        </Card>
        {unit && <FindNew tenancy={tenancy} unit={unit} room={room} />}
        {stay.answer === "staying" && <Hint icon="home">{`${name} told you: "I am staying".`}</Hint>}
        {/* First the answer to the payment. Only "Time to meet" also stays while a part waits. */}
        {phone && (!waiting || timeToMeet(tenancy.details, tenancy.stay)) && <Talk tenancy={tenancy} phone={phone} today={now} />}
        {tenancy.start >= now && (
          <Card className="pb-5">
            <CancelBox tenancyId={id} name={name} start={tenancy.start} can={canCancel({ signed: true, start: tenancy.start, statuses: payments.map(({ status }) => status) }, now)} />
          </Card>
        )}
      </div>
      <div className="flex flex-col gap-4">
        {homeId && ((undone && isNews(undone.undoneOn, now)) || (stay.stays && isNews(stay.stays, now))) && <SentAway homeId={homeId} room={room} />}
        <Payments payments={payments} />
        {stay.on && <WhenLeft tenancy={tenancy} today={now} />}
        {!stay.on && tenancy.start < now && (
          <Card className="flex flex-col gap-3 pb-5">
            <h2 className={heading}>{`Has ${name} left?`}</h2>
            <p className={`-mt-1 ${small}`}>{`Only tap this after ${name} has really moved out.`}</p>
            <ButtonLink look="second" href={`/owner/tenants/${id}/moved-out`}>{`${name} moved out`}</ButtonLink>
          </Card>
        )}
      </div>
    </>
  );
}

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ now?: string; not?: string }> };

export default async function TenantPayments({ params, searchParams }: Props) {
  const person = await only("owner");
  const [{ id }, { now, not }] = await Promise.all([params, searchParams]);
  const tenancy = isId(id) ? await getTenancy(id) : null;
  if (!tenancy) notFound(); // the same answer for a tenant that does not exist and one of another owner
  // Nothing to pay before both have signed.
  if (!tenancy.signedOn && !tenancy.movedOutOn) redirect(tenancy.applicationId ? `/owner/requests/applications/${tenancy.applicationId}` : "/owner/contracts");
  const { payments, movedOutOn, undone, stay } = tenancy;
  const name = firstName(tenancy.name);
  const room = roomWords(tenancy);
  const place = homePlace(tenancy);
  const cancelled = isCancelled(tenancy);
  const left = movedOutOn !== null && !cancelled;

  // "old-" and the id of the payment: what was saved, or that another phone was faster.
  const old = payments.find((entry) => entry.id === (now ?? not)?.replace(/^old-/, ""));
  const saved = now === "out" && left ? `Saved. ${room} is empty now.` : now === "undone" && !left ? `Undone. ${name} lives in ${room} again.` : now?.startsWith("old-") && old ? `Saved. TZS\u00a0${money(old.amount)} from ${name} counts now, and ${name} has the receipt.` : null;
  const lost =
    not && old
      ? `Another phone just recorded a payment: TZS\u00a0${money(old.sentAmount)}, ${methodWords(old)}, paid on ${fullDate(old.paidOn)}. Yours was not saved. If it is different money, record it again.`
      : isLostOut(not)
        ? lostOutWords(not, name, room)
        : null;

  return (
    <>
      <TopRow href={tenancy.homeId ? `/owner/homes/${tenancy.homeId}` : "/owner/rent"} />
      {left ? <PageTitle title={`${name} has moved out`}>{`${place}, until ${fullDate(movedOutOn)}`}</PageTitle> : <PageTitle title={cancelled || !stay.on ? `${name}'s payments` : `${name}${stay.over ? "'s last day was" : " leaves on"} ${fullDate(stay.on)}`}>{place}</PageTitle>}
      {saved && <SavedNote>{saved}</SavedNote>}
      {lost && <ErrorMessage>{lost}</ErrorMessage>}
      {undone && !left && isNews(undone.undoneOn, await today()) && <UndoneNews undone={undone} tenant={name} />}
      <div className="grid items-start gap-4 *:min-w-0 sm:grid-cols-2">
        {cancelled ? (
          <>
            <Card>
              <h2 className="text-[21px] leading-7 font-semibold">Nothing owed</h2>
              <p className="text-base leading-[22px] text-soft">{tenancy.cancelledBy === "tenant" ? `${name} cancelled this move-in` : "You cancelled this move-in"}</p>
            </Card>
            <Payments payments={payments} />
          </>
        ) : left ? (
          <Left tenancy={tenancy} name={name} room={room} ownerId={person.id} />
        ) : (
          <LivesThere tenancy={tenancy} name={name} room={room} ownerId={person.id} />
        )}
      </div>
    </>
  );
}
