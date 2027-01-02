"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./button";
import { useWords } from "./language";
import { SureBox } from "./sure-box";

const HOLD = 1000;
/** Shorter than this is a normal tap. */
const TAP = 300;

type HoldButtonProps = {
  /** What the "Are you sure?" box says. */
  question: string;
  busy: boolean;
  onConfirm: () => void;
};

/**
 * Hold for 1 second to confirm. Letting go early cancels it. A normal tap, a keyboard press or a screen reader
 * opens an "Are you sure?" box, because those cannot hold.
 */
export function HoldButton({ question, busy, onConfirm }: HoldButtonProps) {
  const { answerPay: say } = useWords().t;
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hold = useRef({ from: 0, long: false });
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  function start() {
    hold.current = { from: performance.now(), long: false };
    if (busy) return;
    setHolding(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      hold.current.long = true;
      setHolding(false);
      onConfirm();
    }, HOLD);
  }
  function stop() {
    clearTimeout(timer.current);
    if (performance.now() - hold.current.from >= TAP) hold.current.long = true;
    setHolding(false);
  }

  return (
    <>
      <Button
        className={`hold relative min-w-[100px] flex-1 overflow-hidden ${busy ? "cursor-default" : ""}`}
        aria-disabled={busy}
        aria-haspopup="dialog"
        data-holding={holding}
        onPointerDown={(event) => event.button === 0 && start()}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(event) => event.preventDefault()}
        onClick={(event) => {
          // "detail" is 0 for a keyboard or a screen reader: nobody held anything.
          if (busy || (event.detail && hold.current.long)) return;
          box.current?.showModal();
        }}
      >
        <span aria-hidden="true" className="hold-fill absolute inset-0 bg-bar" />
        {busy && (
          <svg className="spinner relative -mt-1" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" opacity="0.35" />
            <path d="M11 3A8 8 0 0 1 19 11" />
          </svg>
        )}
        <span className="relative">{busy ? say.confirming : holding ? say.keepHolding : say.confirm}</span>
      </Button>
      <span role="status" className="sr-only">
        {busy ? say.confirming : ""}
      </span>
      <SureBox ref={box} question={question} yes={say.confirm} onYes={onConfirm} />
    </>
  );
}
