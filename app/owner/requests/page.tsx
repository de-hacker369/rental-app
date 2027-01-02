import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/cards";
import { Fold } from "@/components/fold";
import { Icon } from "@/components/icons";
import { LetterCircle } from "@/components/letter-circle";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { getWords } from "@/lib/get-words";
import { only } from "@/lib/person";
import { getRequests, type ApplicationRow, type VisitRow } from "@/lib/requests";
import { signState, signWords } from "@/lib/signing";
import type { Words } from "@/lib/speak";
import { today } from "@/lib/today";
import { firstName } from "@/lib/words";

export const generateMetadata = async () => ({ title: (await getWords()).t.requests.page });

type Ask = { id: string; href: string; name: string; title: string; words: string; at: string };
const nameOf = ({ applicant }: ApplicationRow) => applicant?.name ?? "Someone";

function List({ asks }: { asks: Ask[] }) {
  return (
    <ul className="divide-y divide-line border-t border-line">
      {asks.map(({ id, href, name, title, words }) => (
        <li key={id}>
          <Link href={href} className="press flex gap-3.5 py-3.5">
            <LetterCircle name={name} />
            <span className="min-w-0 grow">
              <span className="block text-[17px] leading-[23px] font-semibold wrap-anywhere">{title}</span>
              <span className="block text-pretty text-[15px] leading-5 text-soft wrap-anywhere">{words}</span>
            </span>
            <span className="shrink-0 self-center text-accent">
              <Icon name="next" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Section({ title, number, children }: { title: string; number?: number; children: ReactNode }) {
  return (
    <Card className="flex flex-col pb-2">
      <h2 className="flex items-center gap-2.5 pb-3 text-[19px] leading-[26px] font-semibold">
        {title}
        {!!number && <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-page px-2 pt-0.5 text-[15px] leading-none text-accent">{number}</span>}
      </h2>
      {children}
    </Card>
  );
}
const Nothing = ({ children }: { children: ReactNode }) => <p className="border-t border-line py-3.5 text-[17px] leading-[23px] text-soft">{children}</p>;

function answeredWords(row: ApplicationRow, today: string, words: Words) {
  const { t: { requests: say }, shortDate } = words;
  const { tenancy } = row;
  if (tenancy?.cancelled_at) return tenancy.cancelled_by === "tenant" ? say.tenantCancelled(firstName(nameOf(row))) : say.youCancelled;
  if (tenancy && !tenancy.moved_out_on && !tenancy.signed_at) return say.acceptedSigns(signWords(signState(tenancy, today), nameOf(row), words));
  if (row.status === "accepted") return say.acceptedFrom(shortDate(tenancy?.start_on ?? row.move_in_on));
  if (row.closed === "other home") return say.otherHome;
  if (row.closed === "staying") return say.closedStaying;
  return say.declined;
}

const visitAsk = (row: VisitRow, title: string, words: string): Ask => ({ id: row.id, href: `/owner/requests/visits/${row.id}`, name: row.visitor_name, title, words, at: row.created_at });
const applicationAsk = (row: ApplicationRow, title: string, words: string): Ask => ({ id: row.id, href: `/owner/requests/applications/${row.id}`, name: nameOf(row), title, words, at: row.created_at });

export default async function Requests() {
  await only("owner");
  const { visits, applications } = await getRequests();
  const now = await today();
  const words = await getWords();
  const { t: { requests: say, waitingCard }, shortDate, visitDate, clock } = words;
  const isNext = ({ status, visit_on }: VisitRow) => status === "accepted" && visit_on >= now;

  /** The owner signs, or makes a new contract, before anything else can happen. */
  const toSign = ({ tenancy }: ApplicationRow) => tenancy && !tenancy.moved_out_on && ["owner", "late"].includes(signState(tenancy, now));

  const waiting = [
    ...applications.filter(toSign).map((row) => applicationAsk(row, signState(row.tenancy!, now) === "late" ? waitingCard.newContract(firstName(nameOf(row))) : waitingCard.sign(firstName(nameOf(row))), waitingCard.from(row.unit.property.name, shortDate(row.tenancy!.start_on)))),
    ...applications.filter(({ status }) => status === "waiting").map((row) => applicationAsk(row, waitingCard.wantsToRent(firstName(nameOf(row))), waitingCard.movingIn(row.unit.property.name, shortDate(row.move_in_on)))),
    ...visits.filter(({ status }) => status === "waiting").map((row) => visitAsk(row, waitingCard.wantsToVisit(firstName(row.visitor_name)), `${row.unit.property.name}, ${visitDate(row.visit_on)}, ${clock(row.visit_at.slice(0, 5))}`)),
  ];
  const next = visits.filter(isNext).map((row) => visitAsk(row, `${visitDate(row.visit_on)}, ${clock(row.visit_at.slice(0, 5))}`, `${firstName(row.visitor_name)}, ${row.unit.property.name}`));
  const answered = [
    ...applications.filter((row) => row.status !== "waiting" && !toSign(row)).map((row) => applicationAsk(row, `${firstName(nameOf(row))}, ${row.unit.property.name}`, answeredWords(row, now, words))),
    ...visits
      .filter((row) => row.status !== "waiting" && !isNext(row))
      .map((row) => visitAsk(row, `${firstName(row.visitor_name)}, ${row.unit.property.name}`, row.status === "accepted" ? say.visitOn(visitDate(row.visit_on)) : row.closed === "staying" ? say.visitStaying : say.visitDeclined(visitDate(row.visit_on)))),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <div className="lg:hidden">
        <TopRow href="/owner" />
      </div>
      <PageTitle title={say.title}>
        {waiting.length ? words.t.ownerMenu.waiting(waiting.length) : say.nobody}
      </PageTitle>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Section title={waitingCard.title} number={waiting.length}>
          {waiting.length ? <List asks={waiting} /> : <Nothing>{say.none}</Nothing>}
        </Section>
        <Section title={say.next}>{next.length ? <List asks={next} /> : <Nothing>{say.noVisits}</Nothing>}</Section>
      </div>
      {answered.length > 0 && (
        <Card className="pb-5!">
          <h2 className="pb-3 text-[19px] leading-[26px] font-semibold">{say.answered}</h2>
          <Fold words={say.older(answered.length)}>
            <List asks={answered} />
          </Fold>
        </Card>
      )}
    </>
  );
}
