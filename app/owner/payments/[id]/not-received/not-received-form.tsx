"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { refusePayment } from "@/app/owner/payment-actions";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { ChoiceList } from "@/components/choices";
import { ErrorMessage } from "@/components/error-message";
import { SendButton } from "@/components/send-button";
import { Shake } from "@/components/shake";
import { TextField } from "@/components/text-field";
import { useChecks } from "@/components/use-checks";
import { whyNoAnswer } from "@/lib/no-answer";
import { checkNote, reasons } from "@/lib/payment";
import { money } from "@/lib/words";

const problems = {
  unsure: "We could not check if this was sent. Try again. It will not be sent twice.",
  loggedOut: "You are logged out, so we could not check if this was sent. Log in, then try again. It will not be sent twice.",
  answered: "Not sent. This payment is already confirmed.",
  corrected: "Not sent. This payment is already confirmed.",
  form: "Not sent. Choose what is wrong, then try again.",
};

export function NotReceivedForm({ id, name, amount, words }: { id: string; name: string; amount: number; words: string }) {
  const [reason, setReason] = useState<(typeof reasons)[number] | null>(null);
  const [missing, setMissing] = useState(0);
  const [note, setNote] = useState("");
  const [busy, startSending] = useTransition();
  const [problem, setProblem] = useState<keyof typeof problems | null>(null);
  const sending = useRef(false);
  const { field, checkAll } = useChecks({ note: checkNote });
  const { onChange, valid, ...noteField } = field("note");

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    setProblem(null);
    if (!checkAll(event.currentTarget)) return;
    if (!reason) {
      event.currentTarget.querySelector<HTMLInputElement>("[name=reason]")?.focus();
      return setMissing((count) => count + 1);
    }
    sending.current = true;
    startSending(async () => {
      try {
        setProblem((await refusePayment(id, reason, note)).problem);
      } catch (error) {
        unstable_rethrow(error); // it is saved, and the next page opens
        setProblem(await whyNoAnswer());
      } finally {
        sending.current = false;
      }
    });
  }

  return (
    <form method="post" onSubmit={send} noValidate className="grid items-start gap-4 sm:grid-cols-2">
      <Card>
        <h2 className="text-[27px] leading-9 font-semibold">TZS {money(amount)}</h2>
        <p className="text-base leading-[22px] text-soft">{words}</p>
      </Card>
      <Card className="flex flex-col gap-4 pb-5 sm:col-start-2 sm:row-span-3 sm:row-start-1">
        <Shake count={missing}>
          <ChoiceList label="What is wrong?" name="reason" value={reason} options={reasons.map((value) => ({ value, label: value }))} error={missing && !reason ? "Choose one" : undefined} onChange={setReason} />
        </Shake>
        <TextField
          label="Add a note (optional)"
          autoComplete="off"
          maxLength={300}
          {...noteField}
          valid={valid && note !== ""}
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
            onChange(event);
          }}
        />
      </Card>
      <div className="flex flex-col gap-3">
        {problem && <ErrorMessage>{problems[problem]}</ErrorMessage>}
        <SendButton state={busy ? "sending" : "ready"} label={`Send to ${name}`} sendingLabel="Sending" sentLabel="Sent" />
        <ButtonLink look="second" href="/owner">
          Go back
        </ButtonLink>
      </div>
    </form>
  );
}
