"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { saveDetails } from "@/app/save-details";
import { checkName, checkPhone } from "@/lib/checks";
import { useWords } from "./language";
import { ErrorMessage } from "./error-message";
import { SendButton, type SendState } from "./send-button";
import { TextField } from "./text-field";
import { useChecks } from "./use-checks";

type Problem = "internet" | "server" | "loggedOut";

export function DetailsForm({ name, phone }: { name: string; phone: string }) {
  const words = useWords();
  const { details } = words.t;
  const { field, checkAll } = useChecks({ name: (value) => checkName(value, words), phone: (value) => checkPhone(value, words) });
  const [state, setState] = useState<SendState>("ready");
  const [problem, setProblem] = useState<Problem | null>(null);
  const sending = useRef(false);

  // The tick stays for 2 seconds, then the button is ready again.
  useEffect(() => {
    if (state !== "sent") return;
    const timer = setTimeout(() => setState("ready"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || state === "sent") return;
    const form = event.currentTarget;
    setProblem(null);
    if (!checkAll(form)) return;

    const values = new FormData(form);
    sending.current = true;
    setState("sending");
    try {
      const { saved, loggedOut } = await saveDetails(values.get("name"), values.get("phone"));
      setState(saved ? "sent" : "ready");
      if (!saved) setProblem(loggedOut ? "loggedOut" : "server");
    } catch {
      setState("ready");
      setProblem("internet");
    }
    sending.current = false;
  }

  return (
    <form method="post" onSubmit={save} noValidate className="flex flex-col gap-3.5">
      {problem && <ErrorMessage>{details[problem]}</ErrorMessage>}
      <TextField label={details.name} autoComplete="name" defaultValue={name} {...field("name")} />
      <TextField label={details.phone} type="tel" inputMode="tel" autoComplete="tel" defaultValue={phone} {...field("phone")} />
      <SendButton state={state} label={details.save} sendingLabel={details.saving} sentLabel={details.saved} />
    </form>
  );
}
