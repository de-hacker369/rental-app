"use client";

import { useRef, useState, type FormEvent } from "react";
import { stayOrLeave, type StayProblem } from "@/app/tenant/stay-actions";
import { monthNames } from "@/lib/moved-out";
import { checkLastDay, costOfLeaving, latestWords, lostIfConfirmed, type Stay } from "@/lib/staying";
import { fullDate, money } from "@/lib/words";
import { Send, useAnswer } from "./answer";
import { ButtonLink } from "./button";
import { Card } from "./cards";
import { SureBox } from "./sure-box";
import { TextField } from "./text-field";
import { useChecks } from "./use-checks";
import { heading, Rows, two, type RowList } from "./visit-pieces";

const problems: Record<StayProblem, string> = {
  day: "Not saved. Choose your last day again.",
  later: "Not saved. This day is too late now. Look at the last day you can choose, then try again.",
  loggedOut: "You are logged out. Log in, then try again.",
  unsure: "We could not check if this was saved. Try again. It will not be saved twice.",
};
const body = "text-pretty text-[17px] leading-[23px]";
const small = "text-pretty text-[15px] leading-5 text-soft";
/** The day and the amount never break over two lines. */
const day = (value: string) => fullDate(value).replaceAll(" ", "\u00a0");
const tzs = (amount: number) => `TZS\u00a0${money(amount)}`;

/** With a question: for someone who was leaving. The first "I am staying" asks nothing. */
export function StayButton({ tenancyId, question, look }: { tenancyId: string; question?: string; look?: "second" }) {
  const { answer, busy, message } = useAnswer(problems);
  const box = useRef<HTMLDialogElement>(null);
  const stay = () => answer("stay", () => stayOrLeave(tenancyId, null));
  return (
    <div className="flex flex-col gap-3">
      {message}
      <Send look={look} label="I am staying" busyLabel="Saving" busy={busy("stay")} onClick={() => (question ? box.current?.showModal() : stay())} />
      {question && <SureBox ref={box} question={question} yes="I am staying" onYes={stay} />}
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
  const { answer, busy, message } = useAnswer(problems);
  const check = (value: string) => checkLastDay(value, { today, latest: stay.latest, paidUntil: stay.paidUntil, on: stay.on, monthsPerPayment: months });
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
  const notRefunded = waits ? `Your payment of ${tzs(toConfirm)} still waits for an answer. If ${owner} confirms it, ${tzs(waits)} is not refunded.` : "";
  const forMonths = (span: { from: string; to: string } | null) => (span ? ` for ${monthNames(span)}` : "");

  function question() {
    if (!cost) return "";
    const yours = `Your last day is ${day(last)}`;
    if (again) return `${yours}. The ${months} months stay owed until you have left: ${tzs(cost.owed)}. You can move this day earlier, but not later.${waits ? ` ${notRefunded}` : ""}`;
    if (cost.owed) return `${yours}, and you pay ${tzs(cost.owed)}${forMonths(cost.owes)}. You can move this day earlier, but not later. If you stay after it, the ${months} months are owed again.${waits ? ` ${notRefunded}` : ""}`;
    const lost = cost.lost ? `${tzs(cost.lost)}${forMonths(cost.loses)} is not refunded.${waits ? ` ${notRefunded}` : ""}` : waits ? notRefunded : "You owe nothing more.";
    return `${yours}. ${lost} ${after ? "You can move this day earlier, but not later." : `${owner} sees this at once. You can change your mind until ${owner} marks "Moved out".`}`;
  }

  const inTime = `${owner} sees your last day at once and can look for a new tenant. You can stay in the home until your last day.`;
  const sent = notRefunded ? <p className={body} data-waits>{notRefunded}</p> : toConfirm > 0 && <p className={small}>{`Your payment of ${tzs(toConfirm)} is not counted here, because ${owner} has not answered it yet.`}</p>;
  function side() {
    if (last > stay.latest) {
      return (
        <>
          <h2 className={heading}>Do you want to stay longer?</h2>
          <Table rows={[[`Next ${months} months`, next.months], [toConfirm ? "To pay" : "Rent", tzs(next.amount)]]} />
          <p className={small}>{`If you want to leave now, choose a day until ${day(stay.latest)}.`}</p>
          {toConfirm ? sent : (
            <ButtonLink look="second" href="/tenant/pay">
              {`Pay the next ${months} months`}
            </ButtonLink>
          )}
        </>
      );
    }
    if (!cost) {
      return (
        <>
          <h2 className={heading}>What it costs</h2>
          <p className="text-pretty text-[17px] leading-[23px]">Choose the day, and you see here what you still pay or lose.</p>
        </>
      );
    }
    if (cost.owed) {
      return (
        <>
          <h2 className={heading}>What you still pay</h2>
          <Table rows={[...(cost.owes ? [["For", monthNames(cost.owes)] satisfies [string, string]] : []), ["Rent", tzs(cost.owed)]]} />
          <p className={small}>
            {again
              ? `You already chose a last day for this unpaid time, and then you stayed. So all ${months} months stay owed while you live here. After you have moved out, only the months that you started count.`
              : `You pay only the months that you started. If you stay after your last day, the ${months} months are owed again: ${tzs(period)}, less what you paid.`}
          </p>
          {sent}
        </>
      );
    }
    return (
      <>
        <h2 className={heading}>{cost.lost ? "What you lose" : waits ? "What you can lose" : "Nothing more to pay"}</h2>
        {cost.lost > 0 && <Table rows={[...(cost.loses ? [["Paid, but not used", monthNames(cost.loses)] satisfies [string, string]] : []), ["Not refunded", tzs(cost.lost)]]} />}
        {sent}
        <p className={small}>{inTime}</p>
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
            label="Your last day"
            type="date"
            min={today}
            hint={latestWords(stay, realUntil)}
            {...dayField}
            value={last}
            onChange={(event) => {
              setLast(event.target.value);
              dayField.onChange(event);
            }}
          />
          <Send type="submit" label={stay.on ? "Save the new day" : `Tell ${owner} I am leaving`} busyLabel="Saving" busy={busy("leave")} />
        </form>
        <SureBox ref={box} question={question()} yes="I am leaving" onYes={() => answer("leave", () => stayOrLeave(tenancyId, last))} />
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
