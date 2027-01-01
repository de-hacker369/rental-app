"use client";

import { useState } from "react";
import { logOutHere } from "@/app/(login)/actions";
import { useWords } from "./language";
import { ErrorMessage } from "./error-message";
import { heading } from "./visit-pieces";

/** Someone who is logged in. The name and the phone number come from the account, and the server reads them there again. */
export type Me = { name: string; phone: string };

type NotYouProps = {
  /** True while something is being sent. */
  busy?: boolean;
  /** Runs after the log out, to forget what this person typed. */
  onLeave?: () => void;
  className?: string;
};

/** Logs out and opens this same page again, now for someone else. */
export function NotYou({ busy = false, onLeave, className = "" }: NotYouProps) {
  const { t } = useWords();
  const [state, setState] = useState<"ready" | "leaving" | "failed">("ready");

  async function leave() {
    if (busy || state === "leaving") return;
    setState("leaving");
    const left = await logOutHere().catch(() => false);
    if (!left) return setState("failed");
    onLeave?.();
    location.reload(); // starts clean, so nothing of the last person stays on the screen
  }

  return (
    <div className={className}>
      <button type="button" onClick={leave} className="press flex min-h-11 cursor-pointer items-center pt-1 text-[17px] font-semibold text-accent">
        {state === "leaving" ? t.you.leaving : t.you.notYou}
      </button>
      {state === "failed" && <ErrorMessage>{t.you.failed}</ErrorMessage>}
    </div>
  );
}

export function YourAccount({ me, ...rest }: { me: Me } & NotYouProps) {
  const { t } = useWords();
  return (
    <div>
      <h2 className={heading}>{t.you.title}</h2>
      <p className="text-[17px] leading-[23px] wrap-anywhere text-soft">{[me.name, me.phone].filter(Boolean).join(", ")}</p>
      <NotYou {...rest} className="-mb-2" />
    </div>
  );
}
