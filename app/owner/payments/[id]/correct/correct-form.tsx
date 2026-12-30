"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { correctPayment } from "@/app/owner/payment-actions";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { SendButton } from "@/components/send-button";
import { TextField } from "@/components/text-field";
import { useChecks } from "@/components/use-checks";
import { checkCorrectAmount, checkReason, readAmount } from "@/lib/payment";
import { coverage } from "@/lib/rent";
import { fullDate, money } from "@/lib/words";

const problems = {
  internet: "Not saved. Check your internet, then try again. Everything you typed is still here.",
  server: "Not saved. This is our fault, not yours. Try again in a few minutes.",
  loggedOut: "Not saved, because you are logged out. Log in again in this tab.",
  answered: "Not saved. Open the payment again to see what changed.",
  corrected: "Not saved. This payment was just corrected, maybe on another phone. Open it again to see the new amount.",
  form: "Not saved. Look at the amount and the reason, then try again.",
};

type CorrectFormProps = { newestId: string; name: string; amount: number; words: string; terms: { start: string; rent: number }; paid: number };

export function CorrectForm({ newestId, name, amount: now, words, terms, paid }: CorrectFormProps) {
  const [newId] = useState(() => crypto.randomUUID());
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, startSaving] = useTransition();
  const [problem, setProblem] = useState<keyof typeof problems | null>(null);
  const sending = useRef(false);
  const { field, checkAll } = useChecks({ amount: (value) => checkCorrectAmount(value, now), reason: checkReason });
  const amountField = field("amount");
  const reasonField = field("reason");

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    setProblem(null);
    if (!checkAll(event.currentTarget)) return;
    sending.current = true;
    startSaving(async () => {
      try {
        setProblem((await correctPayment(newId, newestId, amount, reason)).problem);
      } catch (error) {
        unstable_rethrow(error); // it is saved, and the next page opens
        setProblem("internet");
      } finally {
        sending.current = false;
      }
    });
  }

  const paidUntil = checkCorrectAmount(amount, now) ? undefined : coverage(terms, 0, paid - now + readAmount(amount)).paidUntil;
  return (
    <form method="post" onSubmit={save} noValidate className="grid items-start gap-4 sm:grid-cols-2">
      <Card>
        <h2 className="text-base leading-[22px] text-soft">Recorded now</h2>
        <p className="text-[27px] leading-9 font-semibold">TZS {money(now)}</p>
        <p className="text-base leading-[22px] text-soft">{words}</p>
      </Card>
      <Card className="flex flex-col gap-4 pb-5 sm:col-start-2 sm:row-span-3 sm:row-start-1">
        <TextField
          label="Right amount (TZS)"
          inputMode="numeric"
          autoComplete="off"
          hint="Write 0 if the money never came."
          {...amountField}
          value={amount}
          onChange={(event) => {
            setAmount(event.target.value);
            amountField.onChange(event);
          }}
          onBlur={(event) => {
            amountField.onBlur(event);
            if (!Number.isNaN(readAmount(event.target.value))) setAmount(money(readAmount(event.target.value)));
          }}
        />
        <TextField
          label="What was wrong?"
          autoComplete="off"
          maxLength={300}
          placeholder="I typed the amount wrongly"
          {...reasonField}
          value={reason}
          onChange={(event) => {
            setReason(event.target.value);
            reasonField.onChange(event);
          }}
        />
        {paidUntil !== undefined && (
          <p role="status" className="text-base leading-[22px] font-semibold text-accent">
            {paidUntil ? `${name} will be paid until ${fullDate(paidUntil)}` : `${name} will have no full month paid`}
          </p>
        )}
      </Card>
      <div className="flex flex-col gap-3">
        {problem && <ErrorMessage>{problems[problem]}</ErrorMessage>}
        <SendButton state={busy ? "sending" : "ready"} label="Save the correction" sendingLabel="Saving" sentLabel="Saved" />
        <p className="px-1 text-[15px] leading-5 text-soft">The old record stays. If this one is wrong too, you can correct it again.</p>
      </div>
    </form>
  );
}
