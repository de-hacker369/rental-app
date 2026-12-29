"use client";

import { use, useEffect, type ReactNode } from "react";

// The log in ball opens a page only when it is ready. Without this, it would open on the grey shapes of a page that still loads.
let ballTurns: Promise<void> | null = null;
let stop = () => {};

export function startBall() {
  ballTurns ??= new Promise((done) => (stop = done));
}

/** In the owner's and tenant's area: the page is open, so the grey shapes may show again. */
export function useBallLanded() {
  useEffect(() => {
    ballTurns = null;
    stop();
  }, []);
}

/** Goes around the grey shapes of a page that log in can open. */
export function NotDuringLogIn({ children }: { children: ReactNode }) {
  if (ballTurns) use(ballTurns); // React keeps showing the log in page, and opens the next one when it is whole
  return children;
}
