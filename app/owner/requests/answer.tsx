"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { ErrorMessage } from "@/components/error-message";
import { SureBox } from "@/components/sure-box";
import { whyNoAnswer } from "@/lib/no-answer";
import { acceptApplication, answerVisit, cancelMoveIn, declineApplication, type Problem } from "./actions";

const problems: Record<Problem, string> = {
  answered: "This already has another answer. Open the page again to see it.",
  late: "Not saved. The day has already passed.",
  gone: "This is no longer here. Go back to all requests.",
  taken: "Not accepted. Someone else already has this home or room.",
  day: "Not accepted. This room is not free yet on the move-in day. Choose another room.",
  "has home": "Not accepted. This person already has a home with another owner or in another place.",
  waiting: "Not cancelled. A payment waits for your answer. Answer it first.",
  paid: "Not cancelled. You already confirmed a payment for this home.",
  loggedOut: "You are logged out. Log in, then try again.",
  unsure: "We could not check if this was saved. Try again. It will not be saved twice.",
};

/** Sends one answer at a time. When it is saved, the next page opens. */
function useAnswer() {
  const [busy, start] = useTransition();
  const [problem, setProblem] = useState<Problem | null>(null);
  const [which, setWhich] = useState("");
  const sending = useRef(false);
  function answer(name: string, ask: () => Promise<Problem | undefined>) {
    if (sending.current) return;
    sending.current = true;
    setProblem(null);
    setWhich(name);
    start(async () => {
      try {
        setProblem((await ask()) ?? null);
      } catch (error) {
        unstable_rethrow(error); // it is saved, and the next page opens
        setProblem(await whyNoAnswer());
      } finally {
        sending.current = false;
      }
    });
  }
  return { answer, busy: (name: string) => busy && which === name, message: problem && <ErrorMessage>{problems[problem]}</ErrorMessage> };
}

function Send({ label, busyLabel, busy, look, onClick }: { label: string; busyLabel: string; busy: boolean; look?: "second"; onClick: () => void }) {
  return (
    <Button look={look} aria-disabled={busy} onClick={onClick}>
      {busy && (
        <svg className="spinner -mt-1" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8" opacity="0.35" />
          <path d="M11 3A8 8 0 0 1 19 11" />
        </svg>
      )}
      <span aria-live="polite">{busy ? busyLabel : label}</span>
    </Button>
  );
}

const buttons = "grid gap-3 lg:grid-cols-2";

export function AnswerVisit({ id, late }: { id: string; late: boolean }) {
  const { answer, busy, message } = useAnswer();
  return (
    <>
      {message}
      <div className={buttons}>
        {!late && <Send label="Accept the visit" busyLabel="Saving" busy={busy("yes")} onClick={() => answer("yes", () => answerVisit(id, true))} />}
        <Send look="second" label="Decline" busyLabel="Saving" busy={busy("no")} onClick={() => answer("no", () => answerVisit(id, false))} />
      </div>
    </>
  );
}

type AnswerApplicationProps = {
  id: string;
  /** The first name. */
  name: string;
  rooms: { id: string; name: string; in_time: boolean }[];
  /** False when nobody can move in any more: the day has passed, or the home is taken. */
  canAccept: boolean;
  /** The sentence in the "Are you sure?" box, one for each room. */
  sure: Record<string, string>;
};

export function AnswerApplication({ id, name, rooms, canAccept, sure }: AnswerApplicationProps) {
  const { answer, busy, message } = useAnswer();
  const yes = useRef<HTMLDialogElement>(null);
  const no = useRef<HTMLDialogElement>(null);
  const [chosen, setRoom] = useState((rooms.find(({ in_time }) => in_time) ?? rooms[0])?.id ?? "");
  // The room can be given away while this page is open.
  const room = rooms.find((one) => one.id === chosen) ?? rooms[0];
  const accept = canAccept && room;
  return (
    <>
      {accept && rooms.length > 1 && (
        <Card className="flex flex-col gap-3 pb-5">
          <Choices label="Which room do they get?" name="room" wrap value={room.id} options={rooms.map(({ id: value, name: label }) => ({ value, label }))} onChange={setRoom} />
          <p className="text-pretty text-[15px] leading-5 text-soft">{`These ${rooms.length} rooms are free and cost the same. Others who applied can still get the rooms that are left.`}</p>
        </Card>
      )}
      {message}
      <div className={buttons}>
        {accept && <Send label={`Accept ${name}`} busyLabel="Saving" busy={busy("yes")} onClick={() => yes.current?.showModal()} />}
        <Send look="second" label="Decline" busyLabel="Saving" busy={busy("no")} onClick={() => no.current?.showModal()} />
      </div>
      {accept && <SureBox ref={yes} question={sure[room.id]} yes="Accept" onYes={() => answer("yes", () => acceptApplication(id, room.id))} />}
      <SureBox careful ref={no} question={`You cannot change this answer later. ${name} can see it.`} yes="Decline" onYes={() => answer("no", () => declineApplication(id))} />
    </>
  );
}

export function CancelMoveIn({ tenancyId, applicationId, question }: { tenancyId: string; applicationId: string | null; question: string }) {
  const { answer, busy, message } = useAnswer();
  const box = useRef<HTMLDialogElement>(null);
  return (
    <div className="flex flex-col gap-3">
      {message}
      <Send look="second" label="Cancel this move-in" busyLabel="Saving" busy={busy("cancel")} onClick={() => box.current?.showModal()} />
      {/* "Cancel" next to "Cancel this move-in" would confuse, so this box says Yes and No. */}
      <SureBox careful ref={box} question={question} yes="Yes, cancel it" no="No, keep it" onYes={() => answer("cancel", () => cancelMoveIn(tenancyId, applicationId))} />
    </div>
  );
}
