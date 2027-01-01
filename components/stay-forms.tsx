"use client";

import { useRef, useState, type FormEvent } from "react";
import { stayOrLeave, type StayProblem } from "@/app/tenant/stay-actions";
import { monthNames } from "@/lib/moved-out";
import { checkLastDay, costOfLeaving, latestWords, lostIfConfirmed, type Stay } from "@/lib/staying";
import { money } from "@/lib/words";
import { Send, useAnswer } from "./answer";
import { ButtonLink } from "./button";
import { Card } from "./cards";
import { useWords } from "./language";
import { SureBox } from "./sure-box";
import { TextField } from "./text-field";
import { useChecks } from "./use-checks";
import { heading, Rows, two, type RowList } from "./visit-pieces";

const body = "text-pretty text-[17px] leading-[23px]";
const small = "text-pretty text-[15px] leading-5 text-soft";
/** The day and the amount never break over two lines. */
const whole = (day: string) => day.replaceAll(" ", "\u00a0");
const tzs = (amount: number) => `TZS\u00a0${money(amount)}`;

/** With a question: for someone who was leaving. The first "I am staying" asks nothing. */
export function StayButton({ tenancyId, question, look }: { tenancyId: string; question?: string; look?: "second" }) {
  const { leave: say } = useWords().t;
  const { answer, busy, message } = useAnswer<StayProblem>(say);
  const box = useRef<HTMLDialogElement>(null);
  const stay = () => answer("stay", () => stayOrLeave(tenancyId, null));
  return (
    <div className="flex flex-col gap-3">
      {message}
      <Send look={look} label={say.staying} busyLabel={say.saving} busy={busy("stay")} onClick={() => (question ? box.current?.showModal() : stay())} />
      {question && <SureBox ref={box} question={question} yes={say.staying} onYes={stay} />}
    </div>
  );
}

type Terms = { start: string; rent: number; monthsPerPayment: number };
type LeaveProps = {
  tenancyId: string;
  /** The first name. */
  owner: string;
  terms: Terms;
  paid: number;
  realUntil: string | null;
  stay: Pick<Stay, "latest" | "on" | "paidUntil" | "again">;
  /** What staying costs: the next payment. */
  next: { amount: number; months: string };
  /** Sent, and not answered yet. */
  toConfirm: number;
  today: string;
};

/** The last day and "Are you sure?". Next to it, what that day costs. */
export function LeaveForm({ tenancyId, owner, terms, paid, realUntil, stay, next, toConfirm, today }: LeaveProps) {
  const { monthsPerPayment: months } = terms;
  const words = useWords();
  const { leave: say } = words.t;
  const day = (value: string) => whole(words.fullDate(value));
  const { answer, busy, message } = useAnswer<StayProblem>(say);
  const check = (value: string) => checkLastDay(value, { today, latest: stay.latest, paidUntil: stay.paidUntil, on: stay.on, monthsPerPayment: months }, words);
  const { field, checkAll } = useChecks({ day: check });
  const [last, setLast] = useState(stay.on && !check(stay.on) ? stay.on : "");
  const box = useRef<HTMLDialogElement>(null);
  const { valid: _, ...dayField } = field("day");

  const right = last !== "" && !check(last);
  // A last day after the paid time: only the months that start are owed, but only once for each unpaid period.
  const after = last > (stay.paidUntil ?? "");
  const again = after && stay.again;
  const cost = right ? costOfLeaving(terms, paid, last, again, today) : null;
  const period = terms.rent * months;
  // Sent before this answer, and not answered yet: they can still leave, but that money can be lost.
  const waits = right ? lostIfConfirmed(terms, paid, toConfirm, last) : 0;
  const notRefunded = waits ? say.waits(tzs(toConfirm), owner, tzs(waits)) : "";

  function question() {
    if (!cost) return "";
    const all = (...parts: (string | false)[]) => parts.filter(Boolean).join(" ");
    if (again) return all(say.sureAgain(day(last), months, tzs(cost.owed)), notRefunded);
    if (cost.owed) return all(cost.owes ? say.surePayFor(day(last), tzs(cost.owed), monthNames(cost.owes, words), months) : say.surePay(day(last), tzs(cost.owed), months), notRefunded);
    const lost = cost.lost > 0 && (cost.loses ? say.lostFor(tzs(cost.lost), monthNames(cost.loses, words)) : say.lost(tzs(cost.lost)));
    return all(say.sure(day(last)), lost, notRefunded, !lost && !waits && say.nothingMore, after ? say.onlyEarlier : say.canChange(owner));
  }

  const sent = notRefunded ? <p className={body} data-waits>{notRefunded}</p> : toConfirm > 0 && <p className={small}>{say.notCounted(tzs(toConfirm), owner)}</p>;
  function side() {
    if (last > stay.latest) {
      return (
        <>
          <h2 className={heading}>{say.longer}</h2>
          <Table rows={[[say.nextMonths(months), next.months], [toConfirm ? say.toPay : say.rent, tzs(next.amount)]]} />
          <p className={small}>{say.chooseUntil(day(stay.latest))}</p>
          {toConfirm ? sent : (
            <ButtonLink look="second" href="/tenant/pay">
              {say.payNext(months)}
            </ButtonLink>
          )}
        </>
      );
    }
    if (!cost) {
      return (
        <>
          <h2 className={heading}>{say.costs}</h2>
          <p className="text-pretty text-[17px] leading-[23px]">{say.chooseFirst}</p>
        </>
      );
    }
    if (cost.owed) {
      return (
        <>
          <h2 className={heading}>{say.stillPay}</h2>
          <Table rows={[...(cost.owes ? [[say.forLabel, monthNames(cost.owes, words)] satisfies [string, string]] : []), [say.rent, tzs(cost.owed)]]} />
          <p className={small}>
            {again ? say.againRule(months) : say.startedRule(months, tzs(period))}
          </p>
          {sent}
        </>
      );
    }
    return (
      <>
        <h2 className={heading}>{cost.lost ? say.lose : waits ? say.canLose : say.nothingToPay}</h2>
        {cost.lost > 0 && <Table rows={[...(cost.loses ? [[say.notUsed, monthNames(cost.loses, words)] satisfies [string, string]] : []), [say.notRefunded, tzs(cost.lost)]]} />}
        {sent}
        <p className={small}>{say.inTime(owner)}</p>
      </>
    );
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!busy("leave") && checkAll(event.currentTarget)) box.current?.showModal();
  }
  return (
    <div className={two}>
      <Card className="pb-5">
        <form method="post" onSubmit={send} noValidate className="flex flex-col gap-5">
          {message}
          {/* No "max": the phone would hide later days, and the person would not read why they are too late. */}
          <TextField
            label={say.label}
            type="date"
            min={today}
            hint={latestWords(stay, realUntil, words)}
            {...dayField}
            value={last}
            onChange={(event) => {
              setLast(event.target.value);
              dayField.onChange(event);
            }}
          />
          <Send type="submit" label={stay.on ? say.saveNew : say.tell(owner)} busyLabel={say.saving} busy={busy("leave")} />
        </form>
        <SureBox ref={box} question={question()} yes={say.yes} onYes={() => answer("leave", () => stayOrLeave(tenancyId, last))} />
      </Card>
      <Card className="flex flex-col gap-3 pb-5">
        <div role="status" className="flex flex-col gap-3">
          {side()}
        </div>
      </Card>
    </div>
  );
}

const Table = ({ rows }: { rows: RowList }) => (
  <div className="-my-3">
    <Rows rows={rows} />
  </div>
);
