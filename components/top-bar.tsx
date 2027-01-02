"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { MenuFacts } from "@/lib/menu-facts";
import { FindBox } from "./find-box";
import { Icon } from "./icons";
import { useWords } from "./language";
import { ThemeButton } from "./theme-switch";

const choices = [
  { href: "/owner/homes/new", label: "addProperty", icon: "home" },
  { href: "/owner/money/cost", label: "recordCost", icon: "money" },
] as const;

/** Opens two links. Escape, a tap next to it or choosing one closes it. */
function NewButton() {
  const { ownerMenu: say } = useWords().t;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => !box.current?.contains(event.target as Node) && setOpen(false);
    addEventListener("pointerdown", outside);
    return () => removeEventListener("pointerdown", outside);
  }, [open]);

  return (
    <div
      ref={box}
      className="relative"
      onBlur={(event) => event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button ref={button} type="button" aria-expanded={open} aria-controls="new-choices" onClick={() => setOpen(!open)} className="press flex h-12 cursor-pointer items-center gap-2 rounded-[15px] bg-teal pr-5 pl-4 text-[18px] font-semibold text-white">
        <Icon name="plus" />
        <span className="pt-1">{say.new}</span>
      </button>
      <ul id="new-choices" hidden={!open} className="absolute top-[54px] right-0 z-20 w-[230px] rounded-[18px] border border-edge bg-card p-1.5 shadow-lg">
        {choices.map(({ href, label, icon }) => (
          <li key={href}>
            <Link href={href} onClick={() => setOpen(false)} className="press flex h-12 items-center gap-3 rounded-[13px] px-3 text-[17px] font-medium hover:bg-page">
              <span className="text-accent">
                <Icon name={icon} />
              </span>
              <span className="pt-1">{say[label]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Only on a computer. A new owner without homes has nothing to find yet, so only the theme button shows. */
export function TopBar({ facts }: { facts: MenuFacts | null }) {
  const { t } = useWords();
  return (
    <div className="hidden min-h-12 items-center gap-3 lg:flex">
      {!!facts?.homes && <FindBox list={facts.find} shortcut className="w-full max-w-[430px]" />}
      <div className="ml-auto flex gap-3">
        {!!facts?.homes && (
          <Link href="/homes" className="press flex h-12 items-center rounded-[15px] border border-line bg-card px-4 pt-1 text-[17px] font-medium whitespace-nowrap text-accent">
            {t.ownerMenu.publicList}
          </Link>
        )}
        <ThemeButton />
        {!!facts?.homes && <NewButton />}
      </div>
    </div>
  );
}
