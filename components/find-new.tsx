"use client";

import { useState } from "react";
import { setListed } from "@/app/owner/actions";
import { Send } from "./answer";
import { ErrorMessage } from "./error-message";
import { useWords } from "./language";

/** Puts the home of someone who leaves on the public list. The page then shows the switch. */
export function FindNewButton({ unitId }: { unitId: string }) {
  const { t } = useWords();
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
      {failed && <ErrorMessage>{t.talk.notChanged}</ErrorMessage>}
      <Send label={t.talk.findNow} busyLabel={t.details.saving} busy={busy} onClick={list} />
    </>
  );
}
