"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { findIn, type Findable } from "@/lib/menu-facts";
import { Icon } from "./icons";
import { useWords } from "./language";

/** Finds a home or a tenant while you type. The arrow keys and Enter work too. */
export function FindBox({ list, shortcut = false, className = "" }: { list: Findable[]; shortcut?: boolean; className?: string }) {
  const { ownerMenu: say } = useWords().t;
  const id = useId();
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const found = findIn(list, typed);
  const shows = open && typed.trim() !== "";

  useEffect(() => {
    if (!shortcut) return;
    const press = (event: KeyboardEvent) => {
      // Not on a phone or tablet, where this field is hidden.
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k" || !field.current?.offsetParent) return;
      event.preventDefault();
      field.current.select();
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [shortcut]);

  function go(item: Findable) {
    setTyped("");
    setOpen(false);
    field.current?.blur();
    router.push(item.href);
  }

  return (
    <div className={`relative ${className}`} onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}>
      <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-soft">
        <Icon name="search" />
      </span>
      <input
        ref={field}
        type="search"
        role="combobox"
        aria-label={say.find}
        aria-expanded={shows}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={shows && found[at] ? `${id}-${at}` : undefined}
        placeholder={say.find}
        autoComplete="off"
        value={typed}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setTyped(event.target.value);
          setAt(0);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setTyped("");
            setOpen(false);
          } else if (shows && found.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            setAt((at + (event.key === "ArrowDown" ? 1 : found.length - 1)) % found.length);
          } else if (shows && event.key === "Enter" && found[at]) {
            event.preventDefault();
            go(found[at]);
          }
        }}
        className={`h-12 w-full rounded-[15px] border border-line bg-card pt-1 pl-12 text-[17px] text-ink placeholder:text-soft [&::-webkit-search-cancel-button]:hidden ${shortcut ? "pr-20" : "pr-4"}`}
      />
      {shortcut && (
        <kbd aria-hidden="true" className="pointer-events-none absolute inset-y-2.5 right-3 flex items-center rounded-[9px] border border-line px-2 pt-0.5 font-sans text-[15px] text-soft">
          Ctrl K
        </kbd>
      )}
      <span role="status" className="sr-only">
        {shows ? (found.length ? say.found(found.length) : say.nothingFound) : ""}
      </span>
      <ul id={`${id}-list`} role="listbox" aria-label={say.findList} hidden={!shows} className="absolute inset-x-0 top-[54px] z-20 max-h-[60vh] overflow-y-auto rounded-[18px] border border-edge bg-card p-1.5 shadow-lg">
        {found.map((item, i) => (
          <li
            key={item.href}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === at}
            onMouseDown={(event) => event.preventDefault()} // the field keeps the cursor, so the list stays until the tap ends
            onClick={() => go(item)}
            className={`cursor-pointer rounded-[13px] px-3.5 pt-2.5 pb-1.5 ${i === at ? "bg-page" : ""}`}
          >
            <span className="block text-[17px] leading-[22px] font-semibold">{item.name}</span>
            <span className="block text-[15px] leading-5 text-soft">{item.words}</span>
          </li>
        ))}
        {!found.length && <li className="px-3.5 pt-3 pb-2 text-base leading-[22px] text-soft">{say.noName}</li>}
      </ul>
    </div>
  );
}
