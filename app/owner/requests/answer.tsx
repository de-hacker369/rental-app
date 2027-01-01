"use client";

import { useRef, useState } from "react";
import { Send, useAnswer } from "@/components/answer";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { SureBox } from "@/components/sure-box";
import { acceptApplication, answerVisit, declineApplication, type Problem } from "./actions";

const problems: Record<Problem, string> = {
  answered: "This already has another answer. Open the page again to see it.",
  late: "Not saved. The day has already passed.",
  gone: "This is no longer here. Go back to all requests.",
  taken: "Not accepted. Someone else already has this home or room.",
  day: "Not accepted. This room is not free yet on the move-in day. Choose another room.",
  "has home": "Not accepted. This person already has a home with another owner or in another place.",
  "lives there": "Not accepted. The tenant still lives there. Mark \"Moved out\" first.",
  loggedOut: "You are logged out. Log in, then try again.",
  unsure: "We could not check if this was saved. Try again. It will not be saved twice.",
};

const buttons = "grid gap-3 lg:grid-cols-2";

export function AnswerVisit({ id, late }: { id: string; late: boolean }) {
  const { answer, busy, message } = useAnswer(problems);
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
  const { answer, busy, message } = useAnswer(problems);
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
