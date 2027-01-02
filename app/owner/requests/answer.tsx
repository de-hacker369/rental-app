"use client";

import { useRef, useState } from "react";
import { Send, useAnswer } from "@/components/answer";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { useWords } from "@/components/language";
import { SureBox } from "@/components/sure-box";
import { acceptApplication, answerVisit, declineApplication } from "./actions";
import { roomName } from "@/lib/visits";

const buttons = "grid gap-3 lg:grid-cols-2";

export function AnswerVisit({ id, late }: { id: string; late: boolean }) {
  const { t: { answerAsk: say, details } } = useWords();
  const { answer, busy, message } = useAnswer(say.problems);
  return (
    <>
      {message}
      <div className={buttons}>
        {!late && <Send label={say.acceptVisit} busyLabel={details.saving} busy={busy("yes")} onClick={() => answer("yes", () => answerVisit(id, true))} />}
        <Send look="second" label={say.decline} busyLabel={details.saving} busy={busy("no")} onClick={() => answer("no", () => answerVisit(id, false))} />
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
  const words = useWords();
  const { answerAsk: say, details } = words.t;
  const { answer, busy, message } = useAnswer(say.problems);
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
          <Choices label={say.whichRoom} name="room" wrap value={room.id} options={rooms.map(({ id: value, name: label }) => ({ value, label: roomName(label, words) }))} onChange={setRoom} />
          <p className="text-pretty text-[15px] leading-5 text-soft">{say.sameRooms(rooms.length)}</p>
        </Card>
      )}
      {message}
      <div className={buttons}>
        {accept && <Send label={say.acceptName(name)} busyLabel={details.saving} busy={busy("yes")} onClick={() => yes.current?.showModal()} />}
        <Send look="second" label={say.decline} busyLabel={details.saving} busy={busy("no")} onClick={() => no.current?.showModal()} />
      </div>
      {accept && <SureBox ref={yes} question={sure[room.id]} yes={say.accept} onYes={() => answer("yes", () => acceptApplication(id, room.id))} />}
      <SureBox careful ref={no} question={say.sureNo(name)} yes={say.decline} onYes={() => answer("no", () => declineApplication(id))} />
    </>
  );
}
