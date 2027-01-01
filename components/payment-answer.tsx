"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { confirmPayment } from "@/app/owner/payment-actions";
import { whyNoAnswer } from "@/lib/no-answer";
import { firstName, fullDate, money } from "@/lib/words";
import { ButtonLink } from "./button";
import { Card } from "./cards";
import { ErrorMessage } from "./error-message";
import { HoldButton } from "./hold-button";
import { ReceiptPhotoLink } from "./payment-pieces";

const problems = {
  unsure: "We could not check if this was confirmed. Try again. It will not be confirmed twice.",
  loggedOut: "You are logged out, so we could not check if this was confirmed. Log in, then try again. It will not be confirmed twice.",
  answered: "This payment already has an answer. Open the page again to see it.",
  corrected: "This payment already has an answer. Open the page again to see it.",
  form: "Not confirmed. Open the page again, then try again.",
};

/** "stays": the last day of a tenant who sent this after choosing to leave. Confirming it means that they stay. */
type Asked = { id: string; tenant: string; amount: number; stays: string | null };

/** Confirm (hold it, or tap it once) and "Not received". */
export function AnswerButtons({ id, tenant, amount, stays }: Asked) {
  const [busy, startConfirming] = useTransition();
  const [problem, setProblem] = useState<keyof typeof problems | null>(null);
  const sending = useRef(false);
  const name = firstName(tenant);

  function confirm() {
    if (sending.current) return;
    sending.current = true;
    setProblem(null);
    startConfirming(async () => {
      try {
        setProblem((await confirmPayment(id)).problem);
      } catch (error) {
        unstable_rethrow(error); // it is saved, and the next page opens
        setProblem(await whyNoAnswer());
      } finally {
        sending.current = false;
      }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {problem && <ErrorMessage>{problems[problem]}</ErrorMessage>}
      {stays && <p className="text-pretty text-[17px] leading-[23px]" data-stays>{`${name} told you: "I leave on ${fullDate(stays)}". This pays for the time after that day. If you confirm it, ${name} stays.`}</p>}
      <div className="flex gap-2.5">
        <HoldButton busy={busy} onConfirm={confirm} question={`TZS ${money(amount)} from ${name}. After you confirm it, this payment stays on record and cannot be deleted.${stays ? ` ${name} then stays, and does not leave on ${fullDate(stays)}.` : ""}`} />
        <ButtonLink look="second" className="min-w-0 flex-1 px-2" href={`/owner/payments/${id}/not-received`}>
          Not received
        </ButtonLink>
      </div>
      <p className="text-[15px] leading-5 text-soft">Hold Confirm for 1 second, or tap it once.</p>
    </div>
  );
}

/** A payment that waits, on a card of its own. */
export function PaymentToAnswer({ words, hasPhoto, ...payment }: Asked & { words: string; hasPhoto: boolean }) {
  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h2 className="text-[19px] leading-[26px] font-semibold">
          {firstName(payment.tenant)} paid {money(payment.amount)}
        </h2>
        <p className="text-base leading-[22px] text-soft">{words}. Did you receive it?</p>
        {hasPhoto && <ReceiptPhotoLink href={`/owner/payments/${payment.id}/photo`} />}
      </div>
      <AnswerButtons {...payment} />
    </Card>
  );
}
