"use client";

import { useId, useState } from "react";
import { setListed } from "@/app/owner/actions";
import { useWords } from "./language";

type SwitchProps = { label: string; hint: string; error?: string; on: boolean; busy?: boolean; onChange: (on: boolean) => void };

export function Switch({ label, hint, error, on, busy = false, onChange }: SwitchProps) {
  const id = useId();
  return (
    <div className="relative flex items-center justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-lg leading-6 font-semibold after:absolute after:inset-0">
          {label}
        </label>
        <p id={`${id}-note`} role={error ? "alert" : undefined} className={`text-[15px] leading-5 ${error ? "font-medium text-late" : "text-soft"}`}>
          {error ?? hint}
        </p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        aria-disabled={busy}
        aria-describedby={`${id}-note`}
        onClick={() => !busy && onChange(!on)}
        className="relative z-[1] flex h-11 w-[60px] shrink-0 cursor-pointer items-center justify-center rounded-[16px]"
      >
        <span className={`flex h-8 w-14 items-center rounded-[16px] border-[1.5px] p-[3px] ${on ? "justify-end border-transparent bg-teal" : "justify-start border-field bg-card"}`}>
          <span className={`size-6 rounded-[12px] ${on ? "bg-white" : "bg-field"}`} />
        </span>
      </button>
    </div>
  );
}

/** Puts an empty home on the public list. It moves only after the server says it saved. */
export function ListSwitch({ unitId, listed }: { unitId: string; listed: boolean }) {
  const { t } = useWords();
  const say = t.listed;
  const [on, setOn] = useState(listed);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function change(next: boolean) {
    setBusy(true);
    setFailed(false);
    const { saved } = await setListed(unitId, next).catch(() => ({ saved: false }));
    if (saved) setOn(next);
    else setFailed(true);
    setBusy(false);
  }

  const hint = busy ? t.details.saving : on ? say.on : say.off;
  return <Switch label={say.label} hint={hint} error={failed ? t.talk.notChanged : undefined} on={on} busy={busy} onChange={change} />;
}
