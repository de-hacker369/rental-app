"use client";

import { useState } from "react";
import { setListed } from "@/app/owner/actions";
import { Send } from "./answer";
import { ErrorMessage } from "./error-message";

/** Puts the home of someone who leaves on the public list. The page then shows the switch. */
export function FindNewButton({ unitId }: { unitId: string }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function list() {
    if (busy) return;
    setBusy(true);
    const { saved } = await setListed(unitId, true).catch(() => ({ saved: false }));
    setFailed(!saved);
    setBusy(false);
  }
  return (
    <>
      {failed && <ErrorMessage>Not changed. Check your internet, then try again.</ErrorMessage>}
      <Send label="Find a new tenant now" busyLabel="Saving" busy={busy} onClick={list} />
    </>
  );
}
