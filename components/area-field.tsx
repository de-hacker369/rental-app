"use client";

import { useId, useRef, useState, type ChangeEvent, type ComponentProps, type FocusEvent } from "react";
import { findAreas } from "@/lib/areas";
import { useWords } from "./language";
import { TextField } from "./text-field";

type AreaFieldProps = Omit<ComponentProps<typeof TextField>, "value" | "list" | "onChange" | "onBlur" | "children" | "type"> & {
  value: string;
  /** The areas to choose from. Any other area can be typed too. */
  list: string[];
  /** Small words next to an area, such as "3 homes, from 350,000". */
  words?: (area: string) => string | undefined;
  /** What a chosen area writes in the field. */
  write?: (area: string) => string;
  /** Opens the list before anything is typed. */
  openAtOnce?: boolean;
  /** On a phone the list opens above the field, for a field near the bottom. */
  up?: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  onChoose?: (area: string) => void;
};

/** A field with our own list of areas. The arrow keys and Enter work too. */
export function AreaField({ value, list, words, write = (area) => area, openAtOnce = false, up = false, onChange, onBlur, onChoose, ...props }: AreaFieldProps) {
  const id = useId();
  const { t } = useWords();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  // A whole area is already there, so the list shows every other one again.
  const whole = list.some((area) => write(area) === value);
  const found = findAreas(whole ? "" : value, list);
  const shows = open && found.length > 0 && (openAtOnce || value.trim() !== "") && !(whole && !openAtOnce);

  function choose(area: string) {
    // The same as typing it, so the form's own checks run.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input.current, write(area));
    input.current!.dispatchEvent(new Event("input", { bubbles: true }));
    setOpen(false);
    setAt(-1);
    onChoose?.(area);
  }

  return (
    <TextField
      {...props}
      ref={input}
      autoComplete="off"
      role="combobox"
      aria-expanded={shows}
      aria-controls={`${id}-list`}
      aria-autocomplete="list"
      aria-activedescendant={shows && found[at] ? `${id}-${at}` : undefined}
      value={value}
      onFocus={() => setOpen(true)}
      onClick={() => setOpen(true)}
      onBlur={(event) => {
        setOpen(false);
        setAt(-1);
        onBlur?.(event);
      }}
      onChange={(event) => {
        setOpen(true);
        setAt(-1);
        onChange(event);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
        if (!shows) return;
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          const next = event.key === "ArrowDown" ? (at + 1) % found.length : at <= 0 ? found.length - 1 : at - 1;
          setAt(next);
          document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: "nearest" });
        } else if (event.key === "Enter" && found[at]) {
          event.preventDefault();
          choose(found[at]);
        }
      }}
    >
      <ul id={`${id}-list`} role="listbox" aria-label={t.where.areas} hidden={!shows} className={`absolute inset-x-0 ${up ? "bottom-[58px] sm:top-[58px] sm:bottom-auto" : "top-[58px]"} z-20 max-h-[290px] overflow-y-auto rounded-[18px] border border-edge bg-card p-1.5 text-ink shadow-lg`}>
        {shows &&
          found.map((area, i) => (
            <li
              key={area}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === at}
              onMouseDown={(event) => event.preventDefault()} // the field keeps the cursor, so the list stays until the tap ends
              onClick={() => choose(area)}
              className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-[13px] px-3.5 pt-1 text-[17px] leading-[22px] ${i === at ? "bg-page" : ""}`}
            >
              {area}
              {words?.(area) && <span className="text-[15px] text-soft">{words(area)}</span>}
            </li>
          ))}
      </ul>
    </TextField>
  );
}
