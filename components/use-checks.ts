"use client";

import { useState, type ChangeEvent, type FocusEvent } from "react";
import type { Words } from "@/lib/speak";
import { useWords } from "./language";

/** Gives a message that says how to fix the field, or nothing when it is right. */
type Check = (value: string, form: FormData) => string | undefined;
/**
 * What is wrong: the form as it was then, or a message of our own. The words are made while drawing,
 * so they change along when someone changes the language.
 */
type Problem = FormData | string | ((words: Words) => string);
type FieldState = { problem?: Problem; valid?: boolean; shakes: number };

const none: FieldState = { shakes: 0 };
const read = (form: FormData, name: string) => String(form.get(name) ?? "");

/**
 * Checks a field when the person leaves it, not on every letter, and clears an error
 * as soon as it is fixed. checkAll is for the main button: it shows what is missing.
 */
export function useChecks<Name extends string>(checks: Record<Name, Check>) {
  const [fields, setFields] = useState<Partial<Record<Name, FieldState>>>({});
  const names = Object.keys(checks) as Name[];
  const words = useWords();

  const messageFor = (name: Name, problem?: Problem) =>
    problem instanceof FormData ? checks[name](read(problem, name), problem) : typeof problem === "function" ? problem(words) : problem;

  function field(name: Name) {
    const now = fields[name] ?? none;
    return {
      name,
      error: messageFor(name, now.problem),
      valid: now.valid,
      shakeCount: now.shakes,
      onBlur(event: FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
        const { value, form } = event.currentTarget;
        // An empty field waits for the main button. A tap on a button or link must not move the page under the finger.
        if (!value || !form || event.relatedTarget?.closest("button, a")) return;
        const values = new FormData(form);
        const error = checks[name](value, values);
        setFields((all) => ({ ...all, [name]: { ...(all[name] ?? none), problem: error && values, valid: !error } }));
      },
      onChange(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
        const { form } = event.currentTarget;
        if (!form) return;
        const values = new FormData(form);
        setFields((all) => {
          const next = { ...all };
          for (const other of names) {
            const old = all[other];
            if (!old || (!old.problem && !old.valid)) continue;
            const error = checks[other](read(values, other), values);
            // While typing, an error can go away or stay, but a new one never appears.
            next[other] = { ...old, problem: old.problem && error ? values : undefined, valid: !error };
          }
          return next;
        });
      },
    };
  }

  function show(name: Name, problem: Problem, form: HTMLFormElement) {
    setFields((all) => ({ ...all, [name]: { problem, valid: false, shakes: (all[name]?.shakes ?? 0) + 1 } }));
    form.querySelector<HTMLInputElement>(`[name="${name}"]`)?.focus();
  }

  /** True when every field is right. Otherwise it shows each problem and goes to the first one. */
  function checkAll(form: HTMLFormElement) {
    const values = new FormData(form);
    const wrong = names.filter((name) => checks[name](read(values, name), values));
    setFields((all) => {
      const next = { ...all };
      for (const name of names) {
        const error = checks[name](read(values, name), values);
        next[name] = { problem: error && values, valid: !error, shakes: (all[name]?.shakes ?? 0) + (error ? 1 : 0) };
      }
      return next;
    });
    if (wrong.length) form.querySelector<HTMLInputElement>(`[name="${wrong[0]}"]`)?.focus();
    return !wrong.length;
  }

  return { field, checkAll, show };
}
