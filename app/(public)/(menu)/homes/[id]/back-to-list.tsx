"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { IconButton } from "@/components/button";
import { useWords } from "@/components/language";
import { growInto } from "@/components/movement";
import { backToSpot, lastList } from "@/lib/last-list";

/** The list is the page before this one, so the browser still has it. Older browsers cannot tell. */
function listIsBefore(list: string) {
  const all = window.navigation;
  const before = all?.currentEntry && all.entries()[all.currentEntry.index - 1];
  return before?.url === location.origin + list;
}

/** Back to the list, with the same filters and at the same place as before. The photo shrinks into its card. */
export function BackToList() {
  const router = useRouter();
  const { t } = useWords();
  function back(event: MouseEvent) {
    const list = lastList();
    const house = event.currentTarget.closest<HTMLElement>("[data-house]");
    const home = location.pathname;
    growInto(
      house,
      () => {
        const sameSpot = backToSpot();
        if (sameSpot && listIsBefore(list)) router.back();
        else router.push(list, { scroll: !sameSpot });
      },
      () => {
        const photo = document.querySelector<HTMLElement>(`[data-list] a[href="${home}?room=${house?.dataset.house}"] [data-photo]`);
        const box = photo?.getBoundingClientRect();
        return box && box.bottom > 0 && box.top < innerHeight ? photo! : null;
      },
    );
  }
  return <IconButton icon="back" label={t.common.back} onClick={back} />;
}
