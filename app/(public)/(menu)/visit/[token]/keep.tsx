"use client";

import { useEffect } from "react";
import { forget, remember, remembered } from "@/lib/remembered";

/** Keeps the line on the homes page right: another day after a new time, and gone when the home is gone. Only on the phone that asked. */
export function KeepRemembered({ token, visit }: { token: string; visit: { home: string; day: string } | null }) {
  const home = visit?.home;
  const day = visit?.day;
  useEffect(() => {
    const mine = remembered().find((one) => one.token === token);
    if (!mine) return;
    if (!home || !day) forget(token);
    else if (mine.home !== home || mine.day !== day) remember({ token, home, day });
  }, [token, home, day]);
  return null;
}
