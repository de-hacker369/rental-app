"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BackLink, Button, ButtonLink, IconButton } from "@/components/button";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { MailIcon } from "@/components/icons";
import { useWords } from "@/components/language";
import { PageTitle } from "@/components/page-title";
import { SendButton } from "@/components/send-button";
import { TextField } from "@/components/text-field";
import { useChecks } from "@/components/use-checks";
import { checkEmail } from "@/lib/checks";
import { sendResetLink } from "../actions";
import { Corner } from "../corner";

const pause = 60; // Supabase sends one email a minute to the same person

/** Everyone sees this, whatever email they type. So it never tells which emails have an account. */
function SharedLogIn() {
  const { t } = useWords();
  return (
    <p className="px-1 text-base leading-[22px] text-soft">
      {t.forgot.shared}
    </p>
  );
}

export function ForgotPassword() {
  const words = useWords();
  const { t } = words;
  const { field, checkAll } = useChecks({ email: (value) => checkEmail(value, words) });
  const [email, setEmail] = useState(""); // stays in this page: never in the address bar
  const [sent, setSent] = useState(0); // how many times
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [noInternet, setNoInternet] = useState(false);
  const sending = useRef(false);
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sent) return;
    const until = Date.now() + pause * 1000;
    const tick = () => setSeconds(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [sent]);

  // A screen reader starts at the new title.
  const isSent = sent > 0;
  useEffect(() => {
    if (isSent) page.current?.querySelector("h1")?.focus();
  }, [isSent]);

  async function send(to: string) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setNoInternet(false);
    try {
      await sendResetLink(to);
      setEmail(to);
      setSent((count) => count + 1);
    } catch {
      setNoInternet(true);
    }
    sending.current = false;
    setBusy(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setNoInternet(false);
    if (checkAll(form)) void send(String(new FormData(form).get("email")));
  }

  const problem = noInternet && <ErrorMessage>{t.forgot.internet}</ErrorMessage>;

  if (isSent) {
    return (
      <div ref={page} className="flex min-h-[calc(100dvh-3rem)] flex-col gap-4 sm:min-h-0">
        <Corner>
          <IconButton icon="back" label={t.common.back} onClick={() => { setSent(0); setSeconds(0); }} />
        </Corner>
        <PageTitle title={t.forgot.sentTitle}>{t.forgot.sentAbout}</PageTitle>
        <Card className="flex flex-col items-center gap-3.5 pt-7 pb-6 text-center sm:bg-transparent sm:p-0!">
          <span className="flex size-16 items-center justify-center rounded-[20px] bg-page text-accent">
            <MailIcon />
          </span>
          <h2 className="text-xl leading-[27px] font-semibold">{t.forgot.ifExists}</h2>
          <p className="text-[17px] leading-[23px] text-soft">
            {t.forgot.open}
          </p>
          <SharedLogIn />
        </Card>
        <div className="mt-auto flex flex-col gap-3 sm:mt-0">
          {problem}
          <p role="status" className="px-1 text-center text-base leading-[22px] text-soft">
            {sent > 1 ? t.forgot.sentAgain : ""}
          </p>
          <ButtonLink href="/log-in">{t.forgot.back}</ButtonLink>
          <Button look="second" aria-disabled={busy || seconds > 0} onClick={() => { if (seconds === 0) void send(email); }}>
            {busy ? t.forgot.sending : seconds > 0 ? t.forgot.againIn(seconds) : t.forgot.again}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Corner>
        <BackLink href="/log-in" />
      </Corner>
      <PageTitle title={t.forgot.title}>{t.forgot.about}</PageTitle>
      <Card className="sm:bg-transparent sm:p-0!">
        <form method="post" onSubmit={submit} noValidate className="flex flex-col gap-3.5">
          {problem}
          <TextField label={t.login.email} type="email" inputMode="email" autoComplete="username" autoCapitalize="none" placeholder="name@example.com" defaultValue={email} {...field("email")} />
          <SendButton state={busy ? "sending" : "ready"} label={t.forgot.send} sendingLabel={t.forgot.sending} sentLabel={t.forgot.sent} />
        </form>
      </Card>
      <SharedLogIn />
    </div>
  );
}
