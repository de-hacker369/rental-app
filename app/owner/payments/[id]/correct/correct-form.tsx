"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { correctPayment } from "@/app/owner/payment-actions";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { useWords } from "@/components/language";
import { SendButton } from "@/components/send-button";
import { TextField } from "@/components/text-field";
import { useChecks } from "@/components/use-checks";
import { whyNoAnswer } from "@/lib/no-answer";
import { checkCorrectAmount, checkReason, readAmount } from "@/lib/payment";
import { extraWords } from "@/lib/payment-words";
import { coverage } from "@/lib/rent";
import { money } from "@/lib/words";

type CorrectFormProps = { newestId: string; name: string; amount: number; words: string; terms: { start: string; rent: number; monthsPerPayment: number }; paid: number; owed: number; movedOutOn: string | null };

export function CorrectForm({ newestId, name, amount: now, words, terms, paid, owed, movedOutOn }: CorrectFormProps) {
  const all = useWords();
  const { t, fullDate } = all;
  const say = t.correctPay;
  const [newId] = useState(() => crypto.randomUUID());
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, startSaving] = useTransition();
  const [problem, setProblem] = useState<keyof typeof say.problems | null>(null);
  const sending = useRef(false);
  // After a lost answer the first try may be saved, so "now" may be old. Then only the server knows if the amount is new.
  const [maybeSaved, setMaybeSaved] = useState(false);
  const { field, checkAll } = useChecks({ amount: (value) => checkCorrectAmount(value, maybeSaved ? NaN : now, all), reason: (value) => checkReason(value, all) });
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
        const { problem } = await correctPayment(newId, newestId, amount, reason);
        if (problem === "unsure") setMaybeSaved(true);
        setProblem(problem);
      } catch (error) {
        unstable_rethrow(error); // it is saved, and the next page opens
        setMaybeSaved(true);
        setProblem(await whyNoAnswer());
      } finally {
        sending.current = false;
      }
    });
  }

  const paidUntil = checkCorrectAmount(amount, now) ? undefined : coverage(terms, 0, paid - now + readAmount(amount)).paidUntil;
  const extra = paidUntil === undefined ? 0 : readAmount(amount) - now;
  return (
    <form method="post" onSubmit={save} noValidate className="grid items-start gap-4 sm:grid-cols-2">
      <Card>
        <h2 className="text-base leading-[22px] text-soft">{say.now}</h2>
        <p className="text-[27px] leading-9 font-semibold">TZS {money(now)}</p>
        <p className="text-base leading-[22px] text-soft">{words}</p>
      </Card>
      <Card className="flex flex-col gap-4 pb-5 sm:col-start-2 sm:row-span-3 sm:row-start-1">
        <TextField
          label={say.amount}
          inputMode="numeric"
          autoComplete="off"
          hint={say.amountHint}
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
          label={say.wrong}
          autoComplete="off"
          maxLength={300}
          placeholder={say.example}
          {...reasonField}
          value={reason}
          onChange={(event) => {
            setReason(event.target.value);
            reasonField.onChange(event);
          }}
        />
        {paidUntil !== undefined && (
          <div role="status" className="flex flex-col gap-1.5 text-base leading-[22px]">
            {extra > 0 && <p className="font-medium">{extraWords(name, extra, { owed, movedOutOn }, all)}</p>}
            <p className="font-semibold text-accent">{paidUntil ? say.until(name, fullDate(paidUntil)) : say.part(name)}</p>
          </div>
        )}
      </Card>
      <div className="flex flex-col gap-3">
        {problem && <ErrorMessage>{say.problems[problem]}</ErrorMessage>}
        <SendButton state={busy ? "sending" : "ready"} label={say.save} sendingLabel={t.details.saving} sentLabel={t.details.saved} />
        <p className="px-1 text-[15px] leading-5 text-soft">{say.stays}</p>
      </div>
    </form>
  );
}
