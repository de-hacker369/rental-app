"use client";

import { useId, type Ref } from "react";
import { useWords } from "./language";
import { Button } from "./button";

type SureBoxProps = {
  ref: Ref<HTMLDialogElement>;
  title?: string;
  question: string;
  yes: string;
  no?: string;
  onYes: () => void;
  /** For deleting: Cancel is the main button and gets the focus, so a quick tap or Enter deletes nothing. */
  careful?: boolean;
};

/** The "Are you sure?" box. Open it with ref.current.showModal(). */
export function SureBox({ ref, title: words, question, yes, no, onYes, careful = false }: SureBoxProps) {
  const title = useId();
  const { t } = useWords();
  // The same width, but a long answer gets more room and stays on one line.
  const side = "w-auto flex-1 px-3 whitespace-nowrap";
  const close = (button: HTMLElement) => button.closest("dialog")?.close();
  const cancel = (
    <Button key="cancel" className={side} look={careful ? "main" : "second"} onClick={(event) => close(event.currentTarget)}>
      {no ?? t.common.cancel}
    </Button>
  );
  // The browser puts the focus on the first button.
  return (
    <dialog ref={ref} aria-labelledby={title} className="m-auto w-[min(92vw,400px)] rounded-[22px] bg-card p-5 text-ink">
      <h2 id={title} className="font-title text-[21px] leading-[27px] font-bold">
        {words ?? t.common.sure}
      </h2>
      <p className="pt-2 pb-4 text-[17px] leading-[23px] text-soft">{question}</p>
      <div className="flex flex-wrap gap-3">
        {careful && cancel}
        <Button
          className={side}
          look={careful ? "second" : "main"}
          onClick={(event) => {
            close(event.currentTarget);
            onYes();
          }}
        >
          {yes}
        </Button>
        {!careful && cancel}
      </div>
    </dialog>
  );
}
