"use client";

import { useLayoutEffect, useRef, useSyncExternalStore } from "react";

// Movement on the guest pages. The rules for how it looks are in app/globals.css.
// Without this script, in an old browser and with "reduce motion", every page works and every card shows.

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The movement is only for the guest pages, also when one of their cards stands on a tenant's page. */
export const isGuestPage = (path: string) => !/^\/(owner|tenant)(\/|$)/.test(path);

/** Finds something on the next page. When that page is not ready, it gives up: at the grey shapes, or after 0.3 seconds.
 * A cheap phone needs that time to draw the page. Until then the old page would stand there anyway. */
function soon(find: () => HTMLElement | null) {
  return new Promise<HTMLElement | null>((done) => {
    const end = (found: HTMLElement | null) => {
      watch.disconnect();
      clearTimeout(timer);
      done(found);
    };
    const look = () => {
      const found = find();
      if (found) end(found);
      else if (document.querySelector("[data-loading]")) end(null); // the grey shapes show at once
    };
    const watch = new MutationObserver(look);
    watch.observe(document.body, { childList: true, subtree: true });
    const timer = setTimeout(() => end(find()), 300);
    look();
  });
}

let latest: ViewTransition | undefined;
let opening = false;

/** A photo grows into the photo of the next page, or shrinks back. A page that is not ready opens as always. */
export function growInto(from: HTMLElement | null | undefined, go: () => void, find: () => HTMLElement | null) {
  if (opening) return; // a second tap on the same photo
  if (!from || !document.startViewTransition || still()) return go();
  const html = document.documentElement;
  html.dataset.growing = "";
  from.style.viewTransitionName = "house";
  opening = true;
  let to: HTMLElement | null = null;
  const transition = document.startViewTransition(async () => {
    from.style.viewTransitionName = "";
    go();
    to = await soon(find);
    opening = false;
    if (to) to.style.viewTransitionName = "house";
    else transition.skipTransition();
  });
  latest = transition;
  transition.ready.catch(() => {}); // the browser skipped the movement, the page still opens
  transition.finished.finally(() => {
    opening = false;
    if (to) to.style.viewTransitionName = "";
    if (latest === transition) delete html.dataset.growing;
  });
}

// The browser gets a house page in the background, so it is ready at a tap. First the grey shapes, and only then the whole page:
// together they would come at the same time, and a tap in between would show nothing at all.
// Next asks for the shapes in two small pieces with the room in their address, or in one when it knows the first already.
// So two pieces are enough, and after one piece we wait for about twice its time.
const pieces = new Map<string, number>();
const listeners = new Set<() => void>();
let counter: PerformanceObserver | undefined;
const count = (room: string) => pieces.set(room, (pieces.get(room) ?? 0) + 1);
const tellAll = () => listeners.forEach((tell) => tell());

function listen(listener: () => void) {
  if (!counter && window.PerformanceObserver) {
    counter = new PerformanceObserver((list) => {
      for (const { name, duration } of list.getEntries()) {
        const room = name.includes("_rsc=") && new URL(name).searchParams.get("room");
        if (!room) continue;
        count(room);
        if (pieces.get(room) === 1) setTimeout(() => (count(room), tellAll()), 2 * duration + 200);
      }
      tellAll();
    });
    counter.observe({ type: "resource", buffered: true });
  }
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** True when the grey shapes of this home are here. */
export const useShapesReady = (room: string) =>
  useSyncExternalStore(
    listen,
    () => (pieces.get(room) ?? 0) >= 2,
    () => false,
  );

// A card appears softly only the first time. So after "Back", or with another filter, it is simply there.
const seen = new Set<string>();
const keys = new WeakMap<Element, string>();
let watcher: IntersectionObserver | undefined;

function show(entries: IntersectionObserverEntry[]) {
  const row = entries.filter((one) => one.isIntersecting).sort((a, b) => a.boundingClientRect.left - b.boundingClientRect.left);
  row.forEach(({ target }, i) => {
    const card = target as HTMLElement;
    watcher?.unobserve(card);
    seen.add(keys.get(card)!);
    card.style.setProperty("--move-delay", `${Math.min(i, 2) * 50}ms`);
    card.dataset.move = "show";
    card.addEventListener("animationend", () => delete card.dataset.move, { once: true });
  });
}

/** Only a card that is still below the screen waits, so the first screen never does. */
export function useAppear(key: string, on: boolean) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const card = ref.current;
    if (!on || !card || seen.has(key) || still() || !window.IntersectionObserver) return;
    if (card.getBoundingClientRect().top <= innerHeight) {
      seen.add(key);
      return;
    }
    watcher ??= new IntersectionObserver(show, { rootMargin: "0px 0px -24px 0px" });
    keys.set(card, key);
    card.dataset.move = "wait";
    watcher.observe(card);
    return () => {
      watcher?.unobserve(card);
      delete card.dataset.move;
    };
  }, [key, on]);
  return ref;
}
