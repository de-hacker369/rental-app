"use client";

import { Button } from "./button";

export type SendState = "ready" | "sending" | "sent";

type SendButtonProps = {
  state: SendState;
  label: string;
  sendingLabel: string;
  sentLabel: string;
};

/**
 * The "load to check" button. Set "sent" only after the server says it saved.
 * It goes inside a form. While it is sending or sent, a tap does nothing. The
 * form must also ignore a second send, because Enter in a field sends it too.
 */
export function SendButton({ state, label, sendingLabel, sentLabel }: SendButtonProps) {
  const busy = state !== "ready";

  return (
    <>
      <Button
        type="submit"
        aria-disabled={busy}
        className={busy ? "cursor-default" : ""}
        onClick={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        {state === "sending" && (
          <svg className="spinner -mt-1" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" opacity="0.35" />
            <path d="M11 3A8 8 0 0 1 19 11" />
          </svg>
        )}
        {state === "sent" && (
          <svg className="tick -mt-1" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4.5 11.5L9 16L17.5 6.5" />
          </svg>
        )}
        {state === "sending" ? sendingLabel : state === "sent" ? sentLabel : label}
      </Button>
      <span role="status" className="sr-only">
        {state === "sending" ? sendingLabel : state === "sent" ? sentLabel : ""}
      </span>
    </>
  );
}
