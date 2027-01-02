"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { confirmPayment } from "@/app/owner/payment-actions";
import { whyNoAnswer } from "@/lib/no-answer";
import { firstName, money } from "@/lib/words";
import { ButtonLink } from "./button";
import { Card } from "./cards";
import { ErrorMessage } from "./error-message";
import { HoldButton } from "./hold-button";
import { useWords } from "./language";
import { ReceiptPhotoLink } from "./payment-pieces";

/** "stays": the last day of a tenant who sent this after choosing to leave. Confirming it means that they stay. */
type Asked = { id: string; tenant: string; amount: number; stays: string | null };

/** Confirm (hold it, or tap it once) and "Not received". */
export function AnswerButtons({ id, tenant, amount, stays }: Asked) {
  const { t: { answerPay: say }, fullDate } = useWords();
  const [busy, startConfirming] = useTransition();
  const [problem, setProblem] = useState<"unsure" | "loggedOut" | "answered" | "corrected" | "form" | null>(null);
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
      {problem && <ErrorMessage>{say.problems[problem]}</ErrorMessage>}
      {stays && <p className="text-pretty text-[17px] leading-[23px]" data-stays>{say.leaves(name, fullDate(stays))}</p>}
      <div className="flex flex-wrap gap-2.5">
        <HoldButton busy={busy} onConfirm={confirm} question={stays ? say.sureStays(money(amount), name, fullDate(stays)) : say.sure(money(amount), name)} />
        <ButtonLink look="second" className="min-w-max flex-1 px-2" href={`/owner/payments/${id}/not-received`}>
          {say.notReceived}
        </ButtonLink>
      </div>
      <p className="text-[15px] leading-5 text-soft">{say.hold}</p>
    </div>
  );
}

/** A payment that waits, on a card of its own. */
export function PaymentToAnswer({ words, hasPhoto, ...payment }: Asked & { words: string; hasPhoto: boolean }) {
  const { waitingCard: say } = useWords().t;
  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h2 className="text-[19px] leading-[26px] font-semibold">{say.paid(firstName(payment.tenant), money(payment.amount))}</h2>
        <p className="text-base leading-[22px] text-soft">{say.received(words)}</p>
        {hasPhoto && <ReceiptPhotoLink href={`/owner/payments/${payment.id}/photo`} />}
      </div>
      <AnswerButtons {...payment} />
    </Card>
  );
}
