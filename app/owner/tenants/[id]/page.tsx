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
import { getWords } from "@/lib/get-words";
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
import { firstName, lowerFirst, money } from "@/lib/words";
import { CancelBox } from "../../requests/pieces";
import { FindNew, Talk, WhenLeft } from "./stay";

export const generateMetadata = async () => ({ title: (await getWords()).t.ownerTenant.page });

const small = "text-pretty text-[15px] leading-5 text-soft";

const Payments = async ({ payments }: Pick<TenancyView, "payments">) => {
  const { ownerTenant: say } = (await getWords()).t;
  return (
  <Card className="pb-1">
    <h2 className="pb-1 text-[19px] leading-[26px] font-semibold">{payments.length ? say.all : say.none}</h2>
    <PaymentList entries={payments} href="/owner/payments" today={await today()} receipts={false} />
  </Card>
  );
};

/** After an undo, or when a tenant who was leaving stays: people who asked for this home read that the tenant stays. The owner can also send them a message. */
async function SentAway({ homeId, room }: { homeId: string; room: string }) {
  const people = await getSentAway(homeId);
  if (!people.length) return null;
  const { ownerTenant: say } = (await getWords()).t;
  return (
    <Card className="pb-2">
      <h2 className={heading}>{say.tellAll(room)}</h2>
      <p className={`pb-2 ${small}`}>{say.tellAbout}</p>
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
  const words = await getWords();
  const { t, fullDate } = words;
  const say = t.ownerTenant;
  const { id, homeId, unitId, markedOn, details, payments } = tenancy;
  const [after, homes] = await Promise.all([getAfterMovingOut(id), markedOn && homeId ? getHomes(ownerId, homeId) : []]);
  const unit = homes[0]?.units.find((one) => one.id === unitId);
  const again = owedAgain(tenancy, details.paid, await today());
  const why = { late: say.undoLate, taken: say.undoTaken(room), "has home": say.undoHasHome(name) };
  const state = after?.undo;
  return (
    <>
      <div className="flex flex-col gap-4">
        {unit && isEmpty(unit) && (
          <Card className="flex flex-col gap-3 pb-5">
            <h2 className={heading}>{say.isEmpty(room)}</h2>
            <ListSwitch unitId={unit.id} listed={unit.on_public_list} />
          </Card>
        )}
        {markedOn && state === "yes" && (
          <Card className="flex flex-col gap-3 pb-5">
            <h2 className={heading}>{say.mistake}</h2>
            <p className={small}>{say.canUndo(fullDate(undoUntil(markedOn)), room, name)}</p>
            <UndoButton
              tenancyId={id}
              question={
                again.owed
                  ? say.sureUndoOwes(name, room, fullDate(again.from), `TZS\u00a0${money(again.owed)}`)
                  : say.sureUndo(name, room)
              }
            />
          </Card>
        )}
        {markedOn && (state === "late" || state === "taken" || state === "has home") && <p className={`px-1 ${small}`}>{why[state]}</p>}
      </div>
      <div className="flex flex-col gap-4">
        <Card className={`flex flex-col gap-3 ${details.owed ? "pb-5" : ""}`}>
          <div>
            <h2 className={`text-[21px] leading-7 font-semibold ${details.owed ? "text-late" : ""}`}>{details.owed ? say.owes(money(details.owed)) : say.nothingOwed}</h2>
            <p className="text-base leading-[22px] text-soft">{details.owed ? say.owesFor(owedMonths(tenancy, details.paid, details.owed, words)) : paidUntilWords(details, words)}</p>
          </div>
          {details.owed > 0 && (
            <ButtonLink look="second" href={`/owner/tenants/${id}/old-rent`}>
              {say.recordOld}
            </ButtonLink>
          )}
        </Card>
        <Payments payments={payments} />
      </div>
    </>
  );
}

async function LivesThere({ tenancy, name, room, ownerId }: PageProps & { ownerId: string }) {
  const words = await getWords();
  const { t, fullDate, shortMonth } = words;
  const say = t.ownerTenant;
  const { id, details, payments, undone, homeId, unitId, stay } = tenancy;
  const now = await today();
  const waiting = payments.find(({ status }) => status === "waiting");
  const [phone, homes] = await Promise.all([getPhone(tenancy.tenantId), stay.on && homeId ? getHomes(ownerId, homeId) : []]);
  const unit = homes[0]?.units.find((one) => one.id === unitId);
  const part = partPaid(tenancy, details);
  const pink = isLate(details);
  const title = !details.owed ? say.nothingOwed : allSent(details) ? say.toConfirm(money(details.toConfirm)) : details.payBy ? say.isDue(money(details.owed)) : say.owes(money(details.owed));
  const state = details.payBy ? say.canPay(name, fullDate(details.payBy)) : details.daysLate > 0 && lowerFirst(lateWords(details.daysLate, words));
  return (
    <>
      <div className="flex flex-col gap-4">
        {waiting && <PaymentToAnswer stays={staysAfter(tenancy.stay)} id={waiting.id} tenant={tenancy.name} amount={waiting.amount} words={methodWords(waiting, words)} hasPhoto={waiting.hasPhoto} />}
        <Card className="flex flex-col gap-3">
          <div>
            <h2 className={`text-[21px] leading-7 font-semibold ${pink ? "text-late" : ""}`}>{title}</h2>
            <p className="text-pretty text-base leading-[22px] text-soft">{[paidUntilWords(details, words), state].filter(Boolean).join(details.payBy ? ". " : ", ")}</p>
            {part && <p className="pt-1.5 text-pretty text-[17px] leading-[23px]" data-part>{say.part(name, `TZS\u00a0${money(part.got)}`, `TZS\u00a0${money(part.period)}`, fullDate(part.from), fullDate(part.to))}</p>}
          </div>
          <MonthStrip months={details.months.map(({ start, status }) => ({ name: shortMonth(start), status }))} />
          <MonthLegend due={details.months.some(({ status }) => status === "due")} />
        </Card>
        {unit && <FindNew tenancy={tenancy} unit={unit} room={room} words={words} />}
        {stay.answer === "staying" && <Hint icon="home">{say.saidStaying(name)}</Hint>}
        {/* First the answer to the payment. Only "Time to meet" also stays while a part waits. */}
        {phone && (!waiting || timeToMeet(tenancy.details, tenancy.stay)) && <Talk words={words} tenancy={tenancy} phone={phone} today={now} />}
        {tenancy.start >= now && (
          <Card className="pb-5">
            <CancelBox words={words} tenancyId={id} name={name} start={tenancy.start} can={canCancel({ signed: true, start: tenancy.start, statuses: payments.map(({ status }) => status) }, now)} />
          </Card>
        )}
      </div>
      <div className="flex flex-col gap-4">
        {homeId && ((undone && isNews(undone.undoneOn, now)) || (stay.stays && isNews(stay.stays, now))) && <SentAway homeId={homeId} room={room} />}
        <Payments payments={payments} />
        {stay.on && <WhenLeft words={words} tenancy={tenancy} today={now} />}
        {!stay.on && tenancy.start < now && (
          <Card className="flex flex-col gap-3 pb-5">
            <h2 className={heading}>{say.hasLeft(name)}</h2>
            <p className={`-mt-1 ${small}`}>{say.onlyAfter(name)}</p>
            <ButtonLink look="second" href={`/owner/tenants/${id}/moved-out`}>{t.stayNews.movedOut(name)}</ButtonLink>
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
  const words = await getWords();
  const { t, fullDate } = words;
  const say = t.ownerTenant;
  const name = firstName(tenancy.name);
  const room = roomWords(tenancy, words);
  const place = homePlace(tenancy, words);
  const cancelled = isCancelled(tenancy);
  const left = movedOutOn !== null && !cancelled;

  // "old-" and the id of the payment: what was saved, or that another phone was faster.
  const old = payments.find((entry) => entry.id === (now ?? not)?.replace(/^old-/, ""));
  const saved = now === "out" && left ? say.savedOut(room) : now === "undone" && !left ? say.savedUndo(name, room) : now?.startsWith("old-") && old ? say.savedOld(`TZS\u00a0${money(old.amount)}`, name) : null;
  const lost =
    not && old
      ? say.otherPhone(`TZS\u00a0${money(old.sentAmount)}`, methodWords(old, words), fullDate(old.paidOn))
      : isLostOut(not)
        ? lostOutWords(not, name, room, words)
        : null;

  return (
    <>
      <TopRow href={tenancy.homeId ? `/owner/homes/${tenancy.homeId}` : "/owner/rent"} />
      {left ? <PageTitle title={say.hasMovedOut(name)}>{say.until(place, fullDate(movedOutOn))}</PageTitle> : <PageTitle title={cancelled || !stay.on ? say.title(name) : stay.over ? say.lastDayWas(name, fullDate(stay.on)) : t.stayNews.leaves(name, fullDate(stay.on))}>{place}</PageTitle>}
      {saved && <SavedNote>{saved}</SavedNote>}
      {lost && <ErrorMessage>{lost}</ErrorMessage>}
      {undone && !left && isNews(undone.undoneOn, await today()) && <UndoneNews undone={undone} tenant={name} />}
      <div className="grid items-start gap-4 *:min-w-0 sm:grid-cols-2">
        {cancelled ? (
          <>
            <Card>
              <h2 className="text-[21px] leading-7 font-semibold">{say.nothingOwed}</h2>
              <p className="text-base leading-[22px] text-soft">{tenancy.cancelledBy === "tenant" ? say.tenantCancelled(name) : say.youCancelled}</p>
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
