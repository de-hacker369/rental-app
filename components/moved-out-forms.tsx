"use client";

import { useRef, useState, type FormEvent } from "react";
import { markMovedOut, recordOldRent, stillLivingHere, undoMovedOut, type OutProblem } from "@/app/owner/moved-out-actions";
import { ANOTHER, checkOldRent, checkOutDay, checkOwnReason, outReasons, owedAfter } from "@/lib/moved-out";
import { checkPaidOn, checkReference, methods, readAmount, type Method } from "@/lib/payment";
import { fullDate, money } from "@/lib/words";
import { Send, useAnswer } from "./answer";
import { Card } from "./cards";
import { ChoiceList, Choices } from "./choices";
import { SendButton } from "./send-button";
import { SureBox } from "./sure-box";
import { TextArea } from "./text-area";
import { TextField } from "./text-field";
import { useChecks } from "./use-checks";
import { heading, Rows, two } from "./visit-pieces";

const problems: Record<OutProblem, string> = {
  form: "Not saved. Look at the fields, then try again.",
  day: "Not saved. The rent is paid until a later day now. Look at the first day you can choose, then try again.",
  more: "Not saved. This is more than what is still owed now. Maybe a payment was just recorded on another phone.",
  same: "Not saved. This payment is already recorded. Look at the reference and the date.",
  "moved in": "Not saved. \"Moved out\" was just undone, so the tenant can send the payment again.",
  loggedOut: "You are logged out. Log in, then try again.",
  unsure: "We could not check if this was saved. Try again. It will not be saved twice.",
};

type Terms = { start: string; rent: number; monthsPerPayment: number };
type OutProps = { tenancyId: string; name: string; room: string; terms: Terms; paid: number; first: string; firstWords: string; today: string };

/** The day, the reason and "Are you sure?". Next to it, what the tenant still owes on that day. */
export function MovedOutForm({ tenancyId, name, room, terms, paid, first, firstWords, today }: OutProps) {
  const { answer, busy, message } = useAnswer(problems);
  const { field, checkAll } = useChecks({ day: (value) => checkOutDay(value, first, today), own: (value, form) => (form.get("reason") === ANOTHER ? checkOwnReason(value) : undefined) });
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
  const after = checkOutDay(day, first, today) ? null : owedAfter(terms, paid, day, today);
  const owes = after?.owed ? `still owes TZS\u00a0${money(after.owed)}` : "owes nothing";
  return (
    <div className={two}>
      <Card className="pb-5">
        <form method="post" onSubmit={send} noValidate className="flex flex-col gap-5">
          {message}
          <TextField
            label={`Which day did ${name} leave?`}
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
            label="Why?"
            name="reason"
            value={reason}
            options={outReasons.map((value) => ({ value, label: value }))}
            error={noReason && !reason ? "Choose a reason" : undefined}
            onChange={setReason}
          />
          {reason === ANOTHER && (
            <TextArea
              label="Your reason"
              {...ownField}
              value={own}
              onChange={(event) => {
                setOwn(event.target.value);
                ownField.onChange(event);
              }}
            />
          )}
          <p className="-mt-2 text-[15px] leading-5 text-soft">{name} can see the day and the reason.</p>
          <Send type="submit" label={`${name} moved out`} busyLabel="Saving" busy={busy("out")} />
        </form>
        <SureBox
          ref={box}
          question={after ? `${name} moved out on ${fullDate(day)} and ${owes}. ${room} becomes empty. You can undo this for 7 days.` : ""}
          yes="Moved out"
          onYes={() => answer("out", () => markMovedOut(tenancyId, day, reason, own))}
        />
      </Card>
      <Card className="flex flex-col gap-3 pb-5">
        <h2 className={heading}>What happens</h2>
        <div role="status">
          {after ? (
            <div className="-my-3">
              <Rows
                rows={[
                  [`${name} still owes`, after.owed ? <span key="owed" className="text-late">{`TZS ${money(after.owed)}`}</span> : "Nothing"],
                  ...(after.months ? [["For", after.months] satisfies [string, string]] : []),
                  [room, "Empty"],
                ]}
              />
            </div>
          ) : (
            <p className="text-pretty text-[17px] leading-[23px]">{`Choose the day, and you see here what ${name} still owes.`}</p>
          )}
        </div>
        <p className="text-pretty text-[15px] leading-5 text-soft">{`Rent stops counting. ${name} can still read the receipts and the contract.`}</p>
      </Card>
    </div>
  );
}

export function UndoButton({ tenancyId, question }: { tenancyId: string; question: string }) {
  const { answer, busy, message } = useAnswer(problems);
  const box = useRef<HTMLDialogElement>(null);
  return (
    <>
      {message}
      <Send look="second" label="Undo" busyLabel="Saving" busy={busy("undo")} onClick={() => box.current?.showModal()} />
      <SureBox careful ref={box} question={question} yes="Yes, undo it" no="No, keep it" onYes={() => answer("undo", () => undoMovedOut(tenancyId))} />
    </>
  );
}

export function StillLivingButton({ tenancyId }: { tenancyId: string }) {
  const { answer, busy, message } = useAnswer(problems);
  return (
    <div className="flex flex-col gap-3">
      {message}
      <Send label="Still living here" busyLabel="Saving" busy={busy("still")} onClick={() => answer("still", () => stillLivingHere(tenancyId))} />
    </div>
  );
}

/** The id comes from the page, and is the same on two phones. So the same money is never recorded twice. */
export function OldRentForm({ id, tenancyId, owed, today }: { id: string; tenancyId: string; owed: number; today: string }) {
  const { answer, busy, message } = useAnswer(problems);
  const { field, checkAll } = useChecks({
    amount: (value) => checkOldRent(value, owed),
    reference: (value, form) => checkReference(value, String(form.get("method"))),
    paidOn: (value) => checkPaidOn(value, today),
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
            label="Amount (TZS)"
            inputMode="numeric"
            autoComplete="off"
            hint={`${money(owed)} or less. It can be a part.`}
            {...amount}
            onBlur={(event) => {
              amount.onBlur(event);
              const typed = readAmount(event.target.value);
              if (!Number.isNaN(typed)) setForm((old) => ({ ...old, amount: money(typed) }));
            }}
          />
          <p role="status" className="text-base leading-[22px] font-semibold text-accent empty:hidden">
            {left === null ? "" : left ? `TZS\u00a0${money(left)} is still owed after this` : "Nothing is owed after this"}
          </p>
        </div>
        <Choices label="How" name="method" value={form.method} options={methods.map((value) => ({ value, label: value }))} onChange={(method) => setForm((old) => ({ ...old, method }))} />
        <TextField label={form.method === "Cash" ? "Reference (optional)" : "Reference"} autoComplete="off" autoCapitalize="characters" maxLength={100} placeholder="For example SAMPLE-1107" {...bind("reference")} />
        <TextField label="Paid on" type="date" max={today} {...bind("paidOn")} />
        <SendButton state={busy("old") ? "sending" : "ready"} label="Save the payment" sendingLabel="Saving" sentLabel="Saved" />
      </form>
    </Card>
  );
}
