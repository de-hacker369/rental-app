"use client";

import { useId, type Ref } from "react";
import { Button } from "./button";

type SureBoxProps = { ref: Ref<HTMLDialogElement>; question: string; yes: string; onYes: () => void };

/** The "Are you sure?" box. Open it with ref.current.showModal(). */
export function SureBox({ ref, question, yes, onYes }: SureBoxProps) {
  const title = useId();
  const close = (button: HTMLElement) => button.closest("dialog")?.close();
  return (
    <dialog ref={ref} aria-labelledby={title} className="m-auto w-[min(92vw,400px)] rounded-[22px] bg-card p-5 text-ink">
      <h2 id={title} className="font-title text-[21px] leading-[27px] font-bold">
        Are you sure?
      </h2>
      <p className="pt-2 pb-4 text-[17px] leading-[23px] text-soft">{question}</p>
      <div className="flex gap-3">
        <Button
          onClick={(event) => {
            close(event.currentTarget);
            onYes();
          }}
        >
          {yes}
        </Button>
        <Button look="second" onClick={(event) => close(event.currentTarget)}>
          Cancel
        </Button>
      </div>
    </dialog>
  );
}
