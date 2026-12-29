"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/button";
import { ErrorMessage } from "@/components/error-message";
import { SendButton, type SendState } from "@/components/send-button";
import { Shake } from "@/components/shake";
import { TextField } from "@/components/text-field";

// Stands in for the server until step 6. Nothing is sent or saved.
function pretendToSave(works: boolean) {
  return new Promise<boolean>((resolve) => setTimeout(() => resolve(works), 1500));
}

export function DemoForm() {
  const [reference, setReference] = useState("");
  const [noInternet, setNoInternet] = useState(false);
  const [state, setState] = useState<SendState>("ready");
  const [problem, setProblem] = useState<"reference" | "internet" | null>(null);
  const [fieldShakes, setFieldShakes] = useState(0);
  const [buttonShakes, setButtonShakes] = useState(0);
  const sending = useRef(false); // blocks a second send at once, before the screen updates
  const field = useRef<HTMLInputElement>(null);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (sending.current || state === "sent") return;

    if (!reference.trim()) {
      setProblem("reference");
      setFieldShakes((count) => count + 1);
      field.current?.focus();
      return;
    }

    sending.current = true;
    setProblem(null);
    setState("sending");
    const saved = await pretendToSave(!noInternet);
    sending.current = false;

    if (saved) {
      setState("sent");
    } else {
      setState("ready");
      setProblem("internet");
      setButtonShakes((count) => count + 1);
    }
  }

  function startAgain() {
    setReference("");
    setNoInternet(false);
    setState("ready");
    setProblem(null);
  }

  return (
    <form onSubmit={send} noValidate className="flex flex-col gap-4">
      {problem === "reference" && <ErrorMessage>Not sent. Add the payment reference, then try again.</ErrorMessage>}
      {problem === "internet" && <ErrorMessage>Not sent. Check your internet, then try again.</ErrorMessage>}
      <TextField
        ref={field}
        label="Payment reference"
        placeholder="For example SAMPLE-1107"
        autoComplete="off"
        value={reference}
        readOnly={state !== "ready"}
        onChange={(event) => setReference(event.target.value)}
        error={problem === "reference" ? "Copy it from your M-Pesa message" : undefined}
        shakeCount={fieldShakes}
      />
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base leading-[22px]">
        <input
          type="checkbox"
          className="size-[22px] shrink-0 accent-teal"
          checked={noInternet}
          disabled={state !== "ready"}
          onChange={(event) => setNoInternet(event.target.checked)}
        />
        <span className="pt-1">Pretend the internet is down</span>
      </label>
      <Shake count={buttonShakes}>
        <SendButton
          state={state}
          label={problem ? "Try again" : "Send to the owner"}
          sendingLabel="Sending"
          sentLabel="Sent to the owner"
        />
      </Shake>
      {state === "sent" && (
        <Button look="second" onClick={startAgain}>
          Start again
        </Button>
      )}
    </form>
  );
}
