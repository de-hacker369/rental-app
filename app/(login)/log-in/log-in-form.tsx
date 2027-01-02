"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { addTransitionType, startTransition, useRef, useState, type FormEvent } from "react";
import { startBall } from "@/components/ball-waits";
import { ErrorMessage } from "@/components/error-message";
import { useWords } from "@/components/language";
import { aimBall, LogInButton } from "@/components/log-in-button";
import { PasswordField } from "@/components/password-field";
import { TextField } from "@/components/text-field";
import { useChecks } from "@/components/use-checks";
import { checkEmail, checkOldPassword } from "@/lib/checks";
import { placeToApply } from "@/lib/apply-place";
import type { Words } from "@/lib/speak";
import { logIn, type LogInResult } from "../actions";

type Problem = Exclude<LogInResult, { role: string }> | "internet";

function messageFor(problem: Problem, { login }: Words["t"]) {
  if (problem === "internet") return login.internet;
  return problem.problem === "wait" ? login.wait(problem.minutes) : problem.problem === "wrong" ? login.wrong : login.server;
}

export function LogInForm() {
  const router = useRouter();
  const words = useWords();
  const { t } = words;
  const { field, checkAll } = useChecks({ email: (value) => checkEmail(value, words), password: (value) => checkOldPassword(value, words) });
  const [problem, setProblem] = useState<Problem | null>(null);
  const [wrongTries, setWrongTries] = useState(0);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    setProblem(null);
    if (!checkAll(form)) return;

    const values = new FormData(form);
    sending.current = true;
    setBusy(true);
    startTransition(async () => {
      let result: LogInResult | "internet";
      try {
        result = await logIn(values.get("email"), values.get("password"));
      } catch {
        result = "internet";
      }
      if (result !== "internet" && "role" in result) {
        const page = (result.role === "tenant" && placeToApply()) || `/${result.role}`;
        aimBall(form);
        startBall();
        // The ball keeps turning until the page is ready, then grows to open it.
        startTransition(() => {
          addTransitionType("log-in");
          router.replace(page);
        });
        return;
      }
      sending.current = false;
      setBusy(false);
      setProblem(result);
      setWrongTries((count) => count + 1);
      form.querySelector<HTMLInputElement>('[name="password"]')?.focus();
    });
  }

  const { valid: _, shakeCount, ...password } = field("password"); // no tick: we cannot know if it is right

  return (
    <form method="post" onSubmit={send} noValidate className="flex flex-col gap-3 short:gap-2">
      {problem && <ErrorMessage>{messageFor(problem, t)}</ErrorMessage>}
      <TextField start="mail" startFrom="sm" label={t.login.email} type="email" inputMode="email" autoComplete="username" autoCapitalize="none" placeholder="name@example.com" {...field("email")} />
      <PasswordField start="lock" startFrom="sm" label={t.login.password} autoComplete="current-password" {...password} shakeCount={shakeCount + wrongTries} />
      <Link href="/forgot-password" className="press -my-1 tiny:-my-2 flex min-h-11 w-fit items-center pt-1 text-[17px] leading-[23px] font-semibold text-accent">
        {t.login.forgot}
      </Link>
      <LogInButton busy={busy} />
    </form>
  );
}
