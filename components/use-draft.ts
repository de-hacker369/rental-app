"use client";

import { useRef, useState, useSyncExternalStore } from "react";

const never = () => () => {};
/** False on the server and at the first moment in the browser, because only the browser knows what was typed before. */
export const useInBrowser = () => useSyncExternalStore(never, () => true, () => false);

/** What was typed stays in this tab, also when the phone closes the page. Never give it a password. */
export function useDraft<Draft extends object>(place: string, fresh: () => Draft) {
  const [draft, setDraft] = useState(() => {
    const start = fresh();
    try {
      return { ...start, ...(JSON.parse(sessionStorage.getItem(place) ?? "{}") as Partial<Draft>) };
    } catch {
      return start;
    }
  });
  const latest = useRef(draft);
  function set(news: Partial<Draft>) {
    latest.current = { ...latest.current, ...news };
    setDraft(latest.current);
    try {
      sessionStorage.setItem(place, JSON.stringify(latest.current));
    } catch {
      // A private window may refuse. The form still works.
    }
  }
  return { draft, latest, set, clear: () => sessionStorage.removeItem(place) };
}
