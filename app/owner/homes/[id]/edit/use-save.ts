"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { whyNoAnswer } from "@/lib/no-answer";
import type { EditProblem } from "./actions";

const problems = {
  form: "Not saved. Look at the fields, then try again.",
  gone: "Not saved. This was deleted, maybe on another phone.",
  loggedOut: "You are logged out, so we could not check if this was saved. Log in, then try again.",
  unsure: "We could not check if this was saved. Try again. It will not be saved twice.",
  name: "Not saved. Another room has this name.",
  rented: "Not saved. Someone lives here now, so the rent stays the same. Open this page again.",
  photos: "Not saved. One of these photos is gone, maybe removed on another phone. Open this page again.",
  records: "Not deleted. Something new came in while this page was open. The page now shows why it must stay.",
  full: "Not saved. This property cannot have more rooms.",
  unsureDeleted: "We could not check if this was deleted. Try again.",
};

/** Sends one change at a time. After it is saved, the server opens the next page. */
export function useSave({ deletes = false } = {}) {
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
