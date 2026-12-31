import type { ReactNode } from "react";
import { Card } from "./cards";
import { Icon } from "./icons";
import { heading } from "./visit-pieces";

const dots = {
  done: "bg-teal text-white",
  now: "border-[1.5px] border-confirm-edge bg-confirm",
  next: "border border-field",
};
export type Step = { look: keyof typeof dots; title: string; words: string };

/** What happened, what happens now and what comes next, with a line between the circles. */
export function Steps({ title, steps, children }: { title: string; steps: Step[]; children?: ReactNode }) {
  return (
    <Card className={`flex flex-col gap-4 ${children ? "pb-5" : ""}`}>
      <h2 className={heading}>{title}</h2>
      <ol>
        {steps.map(({ look, title: name, words }, i) => (
          <li key={name} aria-current={look === "now" ? "step" : undefined} className="relative flex gap-3.5 pb-5 last:pb-2">
            {i < steps.length - 1 && <span aria-hidden="true" className="absolute top-9 bottom-0 left-[17px] w-0.5 bg-line" />}
            <span aria-hidden="true" className={`flex size-9 shrink-0 items-center justify-center rounded-full ${dots[look]}`}>
              {look === "done" && <Icon name="tick" />}
            </span>
            <span className="min-w-0 pt-0.5">
              <span className="block text-[17px] leading-[23px] font-semibold">{name}</span>
              <span className="block text-[15px] leading-5 text-pretty text-soft">{words}</span>
            </span>
          </li>
        ))}
      </ol>
      {children}
    </Card>
  );
}
