"use client";

import { useRef, useState, type FormEvent } from "react";
import { markMovedOut, recordOldRent, stillLivingHere, undoMovedOut } from "@/app/owner/moved-out-actions";
import { ANOTHER, checkOldRent, checkOutDay, checkOwnReason, outReasons, owedAfter } from "@/lib/moved-out";
import { checkPaidOn, checkReference, methods, readAmount, type Method } from "@/lib/payment";
import { money } from "@/lib/words";
import { Send, useAnswer } from "./answer";
import { Card } from "./cards";
import { ChoiceList, Choices } from "./choices";
import { useWords } from "./language";
import { SendButton } from "./send-button";
import { SureBox } from "./sure-box";
import { TextArea } from "./text-area";
import { TextField } from "./text-field";
import { useChecks } from "./use-checks";
import { heading, Rows, two } from "./visit-pieces";

type Terms = { start: string; rent: number; monthsPerPayment: number };
type OutProps = { tenancyId: string; name: string; room: string; terms: Terms; paid: number; first: string; firstWords: string; today: string };

/** The day, the reason and "Are you sure?". Next to it, what the tenant still owes on that day. */
export function MovedOutForm({ tenancyId, name, room, terms, paid, first, firstWords, today }: OutProps) {
  const words = useWords();
  const { t, fullDate } = words;
  const say = t.outForm;
  const { answer, busy, message } = useAnswer(t.outForm.problems);
  const { field, checkAll } = useChecks({ day: (value) => checkOutDay(value, first, today, words), own: (value, form) => (form.get("reason") === ANOTHER ? checkOwnReason(value, words) : undefined) });
  const [day, setDay] = useState("");
  const [own, setOwn] = useState("");
  const [reason, setReason] = useState<(typeof outReasons)[number] | null>(null);
  const [noReason, setNoReason] = useState(false);
  const box = useRef<HTMLDialogElement>(null);
  const { valid: _, ...dayField } = field("day");
  const { valid: __, ...ownField } = field("own");

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy("out")) return;
    const right = checkAll(event.currentTarget);
    setNoReason(!reason);
    if (right && !reason) event.currentTarget.querySelector<HTMLInputElement>('[name="reason"]')?.focus();
    if (right && reason) box.current?.showModal();
  }
  const after = checkOutDay(day, first, today) ? null : owedAfter(terms, paid, day, today, words);
  const sure = after && (after.owed ? say.sureOwes(name, fullDate(day), `TZS\u00a0${money(after.owed)}`, room) : say.sure(name, fullDate(day), room));
  return (
    <div className={two}>
      <Card className="pb-5">
        <form method="post" onSubmit={send} noValidate className="flex flex-col gap-5">
          {message}
          <TextField
            label={say.whichDay(name)}
            type="date"
            min={first}
            max={today}
            hint={firstWords}
            {...dayField}
            value={day}
            onChange={(event) => {
              setDay(event.target.value);
              dayField.onChange(event);
            }}
          />
          <ChoiceList
            label={say.why}
            name="reason"
            value={reason}
            options={outReasons.map((value) => ({ value, label: t.outReasons[value] }))}
            error={noReason && !reason ? say.chooseReason : undefined}
            onChange={setReason}
          />
          {reason === ANOTHER && (
            <TextArea
              label={say.ownReason}
              {...ownField}
              value={own}
              onChange={(event) => {
                setOwn(event.target.value);
                ownField.onChange(event);
              }}
            />
          )}
          <p className="-mt-2 text-[15px] leading-5 text-soft">{say.canSee(name)}</p>
          <Send type="submit" label={t.stayNews.movedOut(name)} busyLabel={t.details.saving} busy={busy("out")} />
        </form>
        <SureBox
          ref={box}
          question={sure ?? ""}
          yes={t.movedOutAsk.movedOut}
          onYes={() => answer("out", () => markMovedOut(tenancyId, day, reason, own))}
        />
      </Card>
      <Card className="flex flex-col gap-3 pb-5">
        <h2 className={heading}>{say.happens}</h2>
        <div role="status">
          {after ? (
            <div className="-my-3">
              <Rows
                rows={[
                  [say.stillOwes(name), after.owed ? <span key="owed" className="text-late">{`TZS ${money(after.owed)}`}</span> : t.rent.nothing],
                  ...(after.months ? [[t.leave.forLabel, after.months] satisfies [string, string]] : []),
                  [room, t.boxes.empty],
                ]}
              />
            </div>
          ) : (
            <p className="text-pretty text-[17px] leading-[23px]">{say.chooseDay(name)}</p>
          )}
        </div>
        <p className="text-pretty text-[15px] leading-5 text-soft">{say.stops(name)}</p>
      </Card>
    </div>
  );
}

export function UndoButton({ tenancyId, question }: { tenancyId: string; question: string }) {
  const { t } = useWords();
  const say = t.ownerTenant;
  const { answer, busy, message } = useAnswer(t.outForm.problems);
  const box = useRef<HTMLDialogElement>(null);
  return (
    <>
      {message}
      <Send look="second" label={say.undo} busyLabel={t.details.saving} busy={busy("undo")} onClick={() => box.current?.showModal()} />
      <SureBox careful ref={box} question={question} yes={say.yesUndo} no={say.noUndo} onYes={() => answer("undo", () => undoMovedOut(tenancyId))} />
    </>
  );
}

export function StillLivingButton({ tenancyId }: { tenancyId: string }) {
  const { t } = useWords();
  const { answer, busy, message } = useAnswer(t.outForm.problems);
  return (
    <div className="flex flex-col gap-3">
      {message}
      <Send label={t.movedOutAsk.still} busyLabel={t.details.saving} busy={busy("still")} onClick={() => answer("still", () => stillLivingHere(tenancyId))} />
    </div>
  );
}

/** The id comes from the page, and is the same on two phones. So the same money is never recorded twice. */
export function OldRentForm({ id, tenancyId, owed, today }: { id: string; tenancyId: string; owed: number; today: string }) {
  const words = useWords();
  const { t } = words;
  const say = t.oldRent;
  const { answer, busy, message } = useAnswer(t.outForm.problems);
  const { field, checkAll } = useChecks({
    amount: (value) => checkOldRent(value, owed, words),
    reference: (value, form) => checkReference(value, String(form.get("method")), words),
    paidOn: (value) => checkPaidOn(value, today, words),
  });
  const [form, setForm] = useState({ amount: "", method: "M-Pesa" as Method, reference: "", paidOn: today });
  function bind(name: "amount" | "reference" | "paidOn") {
    const { onChange, valid, ...rest } = field(name);
    return {
      ...rest,
      valid: valid && name !== "paidOn" && form[name] !== "",
      value: form[name],
      onChange(event: Parameters<typeof onChange>[0]) {
        const { value } = event.target;
        setForm((old) => ({ ...old, [name]: value }));
        onChange(event);
      },
    };
  }
  const amount = bind("amount");
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!busy("old") && checkAll(event.currentTarget)) answer("old", () => recordOldRent(tenancyId, { id, ...form }));
  }
  const left = checkOldRent(form.amount, owed) ? null : owed - readAmount(form.amount);
  return (
    <Card className="pb-5">
      <form method="post" onSubmit={send} noValidate className="flex flex-col gap-5">
        {message}
        <div className="flex flex-col gap-2">
          <TextField
            label={say.amount}
            inputMode="numeric"
            autoComplete="off"
            hint={say.amountHint(money(owed))}
            {...amount}
            onBlur={(event) => {
              amount.onBlur(event);
              const typed = readAmount(event.target.value);
              if (!Number.isNaN(typed)) setForm((old) => ({ ...old, amount: money(typed) }));
            }}
          />
          <p role="status" className="text-base leading-[22px] font-semibold text-accent empty:hidden">
            {left === null ? "" : left ? say.left(`TZS\u00a0${money(left)}`) : say.nothingLeft}
          </p>
        </div>
        <Choices label={say.how} name="method" value={form.method} options={methods.map((value) => ({ value, label: t.methods[value] }))} onChange={(method) => setForm((old) => ({ ...old, method }))} />
        <TextField label={form.method === "Cash" ? say.referenceOptional : say.reference} autoComplete="off" autoCapitalize="characters" maxLength={100} placeholder={t.pay.example} {...bind("reference")} />
        <TextField label={t.payment.paidOn} type="date" max={today} {...bind("paidOn")} />
        <SendButton state={busy("old") ? "sending" : "ready"} label={say.save} sendingLabel={t.details.saving} sentLabel={t.details.saved} />
      </form>
    </Card>
  );
}
