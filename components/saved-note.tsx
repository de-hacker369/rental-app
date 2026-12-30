import type { ReactNode } from "react";
import { Icon } from "./icons";

/** On the page that opens after saving: a tick and what was saved. */
export function SavedNote({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-start gap-3 rounded-[18px] bg-rise-soft px-[18px] py-3.5 text-base leading-[22px] font-medium text-accent">
      <Icon name="tick" />
      <span>{children}</span>
    </p>
  );
}
