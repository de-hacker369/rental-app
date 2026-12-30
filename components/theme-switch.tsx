"use client";

import { useSyncExternalStore } from "react";
import type { ThemeChoice } from "@/lib/theme";
import { Icon, type IconName } from "./icons";

// "on" uses the attribute on <html>, so the right button is marked before React starts.
const options: { choice: ThemeChoice; label: string; icon: IconName; on: string }[] = [
  { choice: "light", label: "Light", icon: "sun", on: "in-data-[choice=light]:border-transparent in-data-[choice=light]:bg-teal in-data-[choice=light]:font-semibold in-data-[choice=light]:text-white" },
  { choice: "dark", label: "Dark", icon: "moon", on: "in-data-[choice=dark]:border-transparent in-data-[choice=dark]:bg-teal in-data-[choice=dark]:font-semibold in-data-[choice=dark]:text-white" },
  { choice: "phone", label: "Same as my phone", icon: "phone", on: "in-data-[choice=phone]:border-transparent in-data-[choice=phone]:bg-teal in-data-[choice=phone]:font-semibold in-data-[choice=phone]:text-white" },
];

function watchChoice(changed: () => void) {
  const watcher = new MutationObserver(changed);
  watcher.observe(document.documentElement, { attributeFilter: ["data-choice"] });
  return () => watcher.disconnect();
}

let latest: ViewTransition | undefined;

/** The new theme spreads in a circle from the button. Without support, or with reduce motion on, it switches at once. */
function changeTheme(choice: ThemeChoice, button: HTMLElement) {
  const html = document.documentElement;
  const choose = () => window.chooseTheme?.(choice);
  const phoneIsDark = matchMedia("(prefers-color-scheme: dark)").matches;
  const next = choice === "phone" ? (phoneIsDark ? "dark" : "light") : choice;

  if (
    next === html.dataset.theme ||
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    choose();
    return;
  }

  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const size = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  html.style.setProperty("--spread-x", `${x}px`);
  html.style.setProperty("--spread-y", `${y}px`);
  html.style.setProperty("--spread-size", `${size}px`);
  html.dataset.spreading = "";

  const transition = document.startViewTransition(choose);
  latest = transition;
  transition.ready.catch(() => {}); // the browser skipped the movement, the theme still changes
  transition.finished.finally(() => {
    if (latest === transition) delete html.dataset.spreading;
  });
}

/** One button for the top of a computer page. It switches between light and dark. "Same as my phone" is on the account page. */
export function ThemeButton({ look = "page" }: { look?: "page" | "photo" }) {
  return (
    <button
      type="button"
      onClick={(event) => changeTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", event.currentTarget)}
      className={`press flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-[15px] border ${look === "photo" ? "on-dark border-white/40 bg-glass text-white backdrop-blur-[8px]" : "border-line bg-card text-accent"}`}
    >
      <span className="dark:hidden">
        <Icon name="moon" />
        <span className="sr-only">Change to dark</span>
      </span>
      <span className="hidden dark:inline">
        <Icon name="sun" />
        <span className="sr-only">Change to light</span>
      </span>
    </button>
  );
}

export function ThemeSwitch() {
  const chosen = useSyncExternalStore(
    watchChoice,
    () => document.documentElement.dataset.choice,
    () => undefined,
  );

  return (
    <fieldset className="flex flex-wrap gap-1.5">
      <legend className="sr-only">Light or dark theme</legend>
      {options.map(({ choice, label, icon, on }) => (
        <label
          key={choice}
          className={`press relative flex h-12 cursor-pointer items-center gap-2 rounded-[13px] border border-edge bg-card px-3.5 text-base font-medium has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-accent ${on}`}
        >
          <input
            type="radio"
            name="theme"
            value={choice}
            checked={chosen === choice}
            onChange={(event) => changeTheme(choice, event.currentTarget.parentElement!)}
            className="absolute inset-0 cursor-pointer appearance-none opacity-0"
          />
          <Icon name={icon} />
          <span className="pt-1">{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
