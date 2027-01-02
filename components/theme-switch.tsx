"use client";

import type { Theme } from "@/lib/theme";
import { useWords } from "./language";
import { Icon } from "./icons";

let latest: ViewTransition | undefined;

/** The new theme spreads in a circle from the button. Without support, or with reduce motion on, it switches at once. */
function changeTheme(next: Theme, button: HTMLElement) {
  const html = document.documentElement;
  const choose = () => window.chooseTheme?.(next);

  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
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

/** The one button for light and dark, at the top of every page. Without a tap the app follows the phone. */
export function ThemeButton({ look = "page" }: { look?: "page" | "photo" }) {
  const { t } = useWords();
  return (
    <button
      type="button"
      onClick={(event) => changeTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", event.currentTarget)}
      className={`press flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-[15px] border ${look === "photo" ? "on-dark border-white/40 bg-glass text-white backdrop-blur-[8px]" : "border-line bg-card text-accent"}`}
    >
      <span className="dark:hidden">
        <Icon name="moon" />
        <span className="sr-only">{t.common.dark}</span>
      </span>
      <span className="hidden dark:inline">
        <Icon name="sun" />
        <span className="sr-only">{t.common.light}</span>
      </span>
    </button>
  );
}
