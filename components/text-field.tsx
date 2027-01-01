"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { useWords } from "./language";
import { Icon, type IconName } from "./icons";
import { Shake } from "./shake";

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  hint?: string;
  error?: string;
  /** Add 1 for each failed try, so the field shakes again. */
  shakeCount?: number;
  /** Shows a small teal tick: what was typed has the right format. */
  valid?: boolean;
  /** An icon inside the field, on the left. */
  start?: IconName;
  /** "sm": not on a phone. */
  startFrom?: "phone" | "sm";
  /** The label is only for screen readers, because the place says enough. */
  hideLabel?: boolean;
  /** Something that opens under the field, such as a list. */
  children?: ReactNode;
  /** A small button inside the field, on the right. */
  end?: ReactNode;
};

export function TextField({ label, hint, error, shakeCount = 0, valid = false, start, startFrom = "phone", end, hideLabel = false, children, className = "", ...props }: TextFieldProps) {
  const id = useId();
  const { t } = useWords();
  const note = error ?? hint;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "text-base leading-[22px] font-semibold"}>
        {label}
      </label>
      <Shake count={shakeCount} className="relative">
        {start && (
          <span className={`pointer-events-none absolute inset-y-0 left-4 items-center text-accent ${startFrom === "sm" ? "hidden sm:flex" : "flex"}`}>
            <Icon name={start} />
          </span>
        )}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`h-[52px] w-full rounded-[15px] border-[1.5px] bg-card pt-1 ${!start ? "pl-4" : startFrom === "sm" ? "pl-4 sm:pl-12" : "pl-12"} ${end ? "pr-32" : valid ? "pr-12" : "pr-4"} text-lg leading-6 placeholder:text-soft placeholder:opacity-100 ${error ? "border-late" : "border-field"}`}
          {...props}
        />
        <span className="absolute inset-y-0 right-0 flex items-center">
          {valid && !error && (
            <span className={end ? "text-accent" : "pr-4 text-accent"} data-valid>
              <Icon name="tick" />
              <span className="sr-only">{t.common.rightFormat}</span>
            </span>
          )}
          {end}
        </span>
        {children}
      </Shake>
      {note && (
        <p id={`${id}-note`} role={error ? "alert" : undefined} className={`text-[15px] leading-5 ${error ? "font-medium text-late" : "text-soft"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
