"use client";

import { useState, type ReactNode } from "react";
import { useWords } from "./language";
import { Icon } from "./icons";

/** One line that opens a list, and closes it again. */
export function Fold({ words, children, className = "" }: { words: string; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const { t } = useWords();
  return (
    <div className={className}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="press flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 rounded-[16px] bg-page px-4 pt-0.5 text-left text-[17px] leading-[22px]">
        <span className="pt-0.5 text-balance font-medium">{words}</span>
        <span className="flex shrink-0 items-center gap-1.5 font-semibold text-accent">
          <span className="pt-0.5">{open ? t.common.hide : t.common.show}</span>
          <span className={open ? "rotate-180" : ""}>
            <Icon name="open" />
          </span>
        </span>
      </button>
      {open && <div className="px-1 pt-1">{children}</div>}
    </div>
  );
}
