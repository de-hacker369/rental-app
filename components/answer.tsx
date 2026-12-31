"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { ErrorMessage } from "@/components/error-message";
import { whyNoAnswer } from "@/lib/no-answer";

/** Sends one answer at a time. When it is saved, the next page opens. */
export function useAnswer<Problem extends string>(problems: Record<Problem | "loggedOut" | "unsure", string>) {
  const [busy, start] = useTransition();
  const [problem, setProblem] = useState<Problem | "loggedOut" | "unsure" | null>(null);
  const [which, setWhich] = useState("");
  const sending = useRef(false);
  function answer(name: string, ask: () => Promise<Problem | "loggedOut" | "unsure" | undefined>) {
    if (sending.current) return;
    sending.current = true;
    setProblem(null);
    setWhich(name);
    start(async () => {
      try {
        setProblem((await ask()) ?? null);
      } catch (error) {
        unstable_rethrow(error); // it is saved, and the next page opens
        setProblem(await whyNoAnswer());
      } finally {
        sending.current = false;
      }
    });
  }
  return { answer, busy: (name: string) => busy && which === name, message: problem && <ErrorMessage>{problems[problem]}</ErrorMessage> };
}

export function Send({ label, busyLabel, busy, look, type, onClick }: { label: string; busyLabel: string; busy: boolean; look?: "second"; type?: "submit"; onClick?: () => void }) {
  return (
    <Button look={look} type={type} aria-disabled={busy} onClick={onClick}>
      {busy && (
        <svg className="spinner -mt-1" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8" opacity="0.35" />
          <path d="M11 3A8 8 0 0 1 19 11" />
        </svg>
      )}
      <span aria-live="polite">{busy ? busyLabel : label}</span>
    </Button>
  );
}
