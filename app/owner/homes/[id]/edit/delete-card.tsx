"use client";

import { useRef } from "react";
import { Button } from "@/components/button";
import { ErrorMessage } from "@/components/error-message";
import { useWords } from "@/components/language";
import { SureBox } from "@/components/sure-box";
import { deleteProperty, removeRoom } from "./actions";
import { useSave } from "./use-save";

type DeleteCardProps = {
  title: string;
  /** Why it must stay, or null when it can go. */
  stays: string | null;
  /** Shown when it can go. */
  words: string;
  label: string;
  question: string;
  homeId: string;
  /** Only this room, or the whole property. */
  unitId?: string;
};

/** The last card on an edit page. The words say why it can go or must stay, and the server and the database check it again. */
export function DeleteCard({ title, stays, words, label, question, homeId, unitId }: DeleteCardProps) {
  const { editHome: say } = useWords().t;
  const sure = useRef<HTMLDialogElement>(null);
  const { busy, problem, save } = useSave({ deletes: true });
  return (
    <>
      <h2 className="text-[19px] leading-[26px] font-semibold">{title}</h2>
      <p className="text-[17px] leading-[23px] text-soft">{stays ?? words}</p>
      {problem && <ErrorMessage>{problem}</ErrorMessage>}
      {!stays && (
        <>
          <Button look="second" aria-haspopup="dialog" aria-disabled={busy} onClick={() => !busy && sure.current?.showModal()}>
            {busy ? say.deleting : label}
          </Button>
          <SureBox careful ref={sure} question={question} yes={unitId ? say.remove : say.delete} onYes={() => save(() => (unitId ? removeRoom(homeId, unitId) : deleteProperty(homeId)))} />
        </>
      )}
    </>
  );
}
