"use client";

import { useId, type Ref } from "react";
import { Button } from "./button";

type SureBoxProps = {
  ref: Ref<HTMLDialogElement>;
  question: string;
  yes: string;
  no?: string;
  onYes: () => void;
  /** For deleting: Cancel is the main button and gets the focus, so a quick tap or Enter deletes nothing. */
  careful?: boolean;
};

/** The "Are you sure?" box. Open it with ref.current.showModal(). */
export function SureBox({ ref, question, yes, no = "Cancel", onYes, careful = false }: SureBoxProps) {
  const title = useId();
  const close = (button: HTMLElement) => button.closest("dialog")?.close();
  const cancel = (
    <Button key="cancel" look={careful ? "main" : "second"} onClick={(event) => close(event.currentTarget)}>
      {no}
    </Button>
  );
  // The browser puts the focus on the first button.
  return (
    <dialog ref={ref} aria-labelledby={title} className="m-auto w-[min(92vw,400px)] rounded-[22px] bg-card p-5 text-ink">
      <h2 id={title} className="font-title text-[21px] leading-[27px] font-bold">
        Are you sure?
      </h2>
      <p className="pt-2 pb-4 text-[17px] leading-[23px] text-soft">{question}</p>
      <div className="flex gap-3">
        {careful && cancel}
        <Button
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
