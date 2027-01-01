import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { BackLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Fold } from "@/components/fold";
import { Icon } from "@/components/icons";
import { LetterCircle } from "@/components/letter-circle";
import { PageTitle } from "@/components/page-title";
import { only } from "@/lib/person";
import { getRequests, type ApplicationRow, type VisitRow } from "@/lib/requests";
import { signState, signWords } from "@/lib/signing";
import { today } from "@/lib/today";
import { firstName, shortDate, visitDate } from "@/lib/words";

export const metadata: Metadata = { title: "Requests" };

type Ask = { id: string; href: string; name: string; title: string; words: string; at: string };
const clock = (time: string) => time.slice(0, 5);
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

function answeredWords(row: ApplicationRow, today: string) {
  const { tenancy } = row;
  if (tenancy?.cancelled_at) return tenancy.cancelled_by === "tenant" ? `${firstName(nameOf(row))} cancelled the move-in` : "You cancelled the move-in";
  if (tenancy && !tenancy.moved_out_on && !tenancy.signed_at) return `Accepted. ${signWords(signState(tenancy, today), nameOf(row))}`;
  if (row.status === "accepted") return `Accepted, from ${shortDate(tenancy?.start_on ?? row.move_in_on)}`;
  if (row.closed === "other home") return "Got another home";
  if (row.closed === "staying") return "Closed, the tenant is staying";
  return "Application declined";
}

const visitAsk = (row: VisitRow, title: string, words: string): Ask => ({ id: row.id, href: `/owner/requests/visits/${row.id}`, name: row.visitor_name, title, words, at: row.created_at });
const applicationAsk = (row: ApplicationRow, title: string, words: string): Ask => ({ id: row.id, href: `/owner/requests/applications/${row.id}`, name: nameOf(row), title, words, at: row.created_at });

export default async function Requests() {
  await only("owner");
  const { visits, applications } = await getRequests();
  const now = await today();
  const isNext = ({ status, visit_on }: VisitRow) => status === "accepted" && visit_on >= now;

  /** The owner signs, or makes a new contract, before anything else can happen. */
  const toSign = ({ tenancy }: ApplicationRow) => tenancy && !tenancy.moved_out_on && ["owner", "late"].includes(signState(tenancy, now));

  const waiting = [
    ...applications.filter(toSign).map((row) => applicationAsk(row, signState(row.tenancy!, now) === "late" ? `${firstName(nameOf(row))} needs a new contract` : `Sign ${firstName(nameOf(row))}'s contract`, `${row.unit.property.name}, from ${shortDate(row.tenancy!.start_on)}`)),
    ...applications.filter(({ status }) => status === "waiting").map((row) => applicationAsk(row, `${firstName(nameOf(row))} wants to rent`, `${row.unit.property.name}, moving in ${shortDate(row.move_in_on)}`)),
    ...visits.filter(({ status }) => status === "waiting").map((row) => visitAsk(row, `${firstName(row.visitor_name)} wants to visit`, `${row.unit.property.name}, ${visitDate(row.visit_on)}, ${clock(row.visit_at)}`)),
  ];
  const next = visits.filter(isNext).map((row) => visitAsk(row, `${visitDate(row.visit_on)}, ${clock(row.visit_at)}`, `${firstName(row.visitor_name)}, ${row.unit.property.name}`));
  const answered = [
    ...applications.filter((row) => row.status !== "waiting" && !toSign(row)).map((row) => applicationAsk(row, `${firstName(nameOf(row))}, ${row.unit.property.name}`, answeredWords(row, now))),
    ...visits
      .filter((row) => row.status !== "waiting" && !isNext(row))
      .map((row) => visitAsk(row, `${firstName(row.visitor_name)}, ${row.unit.property.name}`, row.status === "accepted" ? `Visit on ${visitDate(row.visit_on)}` : row.closed === "staying" ? "Visit closed, the tenant is staying" : `Visit on ${visitDate(row.visit_on)}, declined`)),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <div className="lg:hidden">
        <BackLink href="/owner" />
      </div>
      <PageTitle title="Who wants your homes">
        {!waiting.length ? "Nobody is waiting for your answer" : waiting.length === 1 ? "1 person is waiting for your answer" : `${waiting.length} people are waiting for your answer`}
      </PageTitle>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Section title="Waiting for you" number={waiting.length}>
          {waiting.length ? <List asks={waiting} /> : <Nothing>New visits and applications show here.</Nothing>}
        </Section>
        <Section title="Next visits">{next.length ? <List asks={next} /> : <Nothing>No visits planned.</Nothing>}</Section>
      </div>
      {answered.length > 0 && (
        <Card className="pb-5!">
          <h2 className="pb-3 text-[19px] leading-[26px] font-semibold">Answered</h2>
          <Fold words={answered.length === 1 ? "1 older request" : `${answered.length} older requests`}>
            <List asks={answered} />
          </Fold>
        </Card>
      )}
    </>
  );
}
