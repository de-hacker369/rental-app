import Link from "next/link";
import type { ReactNode } from "react";
import { methodWords } from "@/lib/payment-words";
import type { Coming, Home } from "@/lib/homes";
import type { Words } from "@/lib/speak";
import { firstName, money } from "@/lib/words";
import { Card } from "./cards";
import { Icon } from "./icons";
import { LetterCircle } from "./letter-circle";
import { AnswerButtons } from "./payment-answer";
import { keepLastTwoTogether } from "./page-title";
import { ReceiptPhotoLink } from "./payment-pieces";

/** More than this, and the rest is one tap away on the Rent page. */
const MOST = 4;

function Row({ name, title, words, children, end }: { name: string; title: string; words: string; children?: ReactNode; end?: ReactNode }) {
  return (
    <div className="flex gap-3.5 py-3.5">
      <LetterCircle name={name} />
      <div className="min-w-0 grow">
        <h3 className="text-[17px] leading-[23px] font-semibold">{keepLastTwoTogether(title)}</h3>
        <p className="text-pretty text-[15px] leading-5 text-soft">{words}</p>
        {children}
      </div>
      {end}
    </div>
  );
}

/** The owner signs first, or makes a new contract when the start day has passed. */
const needsYou = (coming: Coming | null) => coming !== null && coming.state !== "tenant";

/** How many people wait for an answer or a signature: payments, visitors and people who want to rent. */
export const peopleWaiting = (homes: Home[]) =>
  homes.reduce((all, home) => all + home.waiting.length + home.units.reduce((sum, { viewings, applications, coming }) => sum + viewings.length + applications.length + (needsYou(coming) ? 1 : 0), 0), 0);

/** Everyone who waits for the owner. The first payment can be answered here, the others open their own page. */
export function WaitingCard({ homes, words: all }: { homes: Home[]; words: Words }) {
  const { t: { waitingCard: say }, shortDate, visitDate } = all;
  const payments = homes.flatMap(({ waiting }) => waiting);
  const asks = homes.flatMap((home) =>
    home.units.flatMap((unit) => [
      ...(unit.coming && needsYou(unit.coming)
        ? [{ id: unit.coming.id, href: unit.coming.href, name: unit.coming.name, title: unit.coming.state === "late" ? say.newContract(firstName(unit.coming.name)) : say.sign(firstName(unit.coming.name)), words: say.from(home.name, shortDate(unit.coming.start)) }]
        : []),
      ...unit.applications.map(({ id, name, moveInOn }) => ({ id, href: `/owner/requests/applications/${id}`, name, title: say.wantsToRent(firstName(name)), words: say.movingIn(home.name, shortDate(moveInOn)) })),
      ...unit.viewings.map(({ id, name, visitOn }) => ({ id, href: `/owner/requests/visits/${id}`, name, title: say.wantsToVisit(firstName(name)), words: `${home.name}, ${visitDate(visitOn)}` })),
    ]),
  );
  const people = payments.length + asks.length;

  return (
    <Card className="flex flex-col pb-2">
      <h2 className="flex items-center gap-2.5 pb-3 text-[19px] leading-[26px] font-semibold">
        {say.title}
        {people > 0 && <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-page px-2 pt-0.5 text-[15px] leading-none text-accent">{people}</span>}
      </h2>
      <ul className="divide-y divide-line border-t border-line">
        {!people && <li className="py-3.5 text-[17px] leading-[23px] text-soft">{say.nobody}</li>}
        {payments.slice(0, MOST).map((payment, i) => {
          const { id, tenant, amount, hasPhoto, stays } = payment;
          const words = { name: tenant, title: say.paid(firstName(tenant), money(amount)), words: methodWords(payment, all) };
          return (
            <li key={id}>
              {i ? (
                <Link href={`/owner/payments/${id}`} className="press block">
                  <Row {...words} end={<span className="self-center text-accent"><Icon name="next" /></span>} />
                </Link>
              ) : (
                <div className="pb-3.5">
                  <Row {...words} words={say.received(words.words)}>
                    {hasPhoto && <ReceiptPhotoLink href={`/owner/payments/${id}/photo`} />}
                  </Row>
                  <AnswerButtons id={id} tenant={tenant} amount={amount} stays={stays} />
                </div>
              )}
            </li>
          );
        })}
        {payments.length > MOST && (
          <li>
            <Link href="/owner/rent" className="press flex min-h-12 items-center justify-between pt-1 text-[17px] font-semibold text-accent">
              {say.morePayments(payments.length - MOST)} <Icon name="next" />
            </Link>
          </li>
        )}
        {asks.slice(0, MOST).map(({ id, href, ...ask }) => (
          <li key={id}>
            <Link href={href} className="press block">
              <Row {...ask} end={<span className="self-center text-accent"><Icon name="next" /></span>} />
            </Link>
          </li>
        ))}
        {asks.length > MOST && <li className="py-3.5 text-[15px] leading-5 text-soft">{say.morePeople(asks.length - MOST)}</li>}
        <li>
          <Link href="/owner/requests" className="press flex min-h-12 items-center justify-between pt-1 text-[17px] font-semibold text-accent">
            {say.all} <Icon name="next" />
          </Link>
        </li>
      </ul>
    </Card>
  );
}
