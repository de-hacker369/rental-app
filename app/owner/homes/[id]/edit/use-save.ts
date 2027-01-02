"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { useWords } from "@/components/language";
import { whyNoAnswer } from "@/lib/no-answer";
import type { EditProblem } from "./actions";

/** Sends one change at a time. After it is saved, the server opens the next page. */
export function useSave({ deletes = false } = {}) {
  const { problems } = useWords().t.editHome;
  const [busy, start] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);
  const sending = useRef(false);

  function save(action: () => Promise<EditProblem>) {
    if (sending.current) return;
    sending.current = true;
    setProblem(null);
    start(async () => {
      const show = (name: EditProblem["problem"]) => setProblem(problems[deletes && name === "unsure" ? "unsureDeleted" : name]);
      try {
        show((await action()).problem);
      } catch (error) {
        unstable_rethrow(error); // it is saved, and the next page opens
        show(await whyNoAnswer());
      } finally {
        sending.current = false;
      }
    });
  }
  return { busy, problem, setProblem, save };
}
