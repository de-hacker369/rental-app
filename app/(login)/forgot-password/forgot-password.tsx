"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BackLink, Button, ButtonLink, IconButton } from "@/components/button";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { MailIcon } from "@/components/icons";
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
  return (
    <p className="px-1 text-base leading-[22px] text-soft">
      Did someone give you a log in for testing? Its password cannot be changed here. Ask that person for help.
    </p>
  );
}

export function ForgotPassword() {
  const { field, checkAll } = useChecks({ email: checkEmail });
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

  const problem = noInternet && <ErrorMessage>Not sent. Check your internet, then try again.</ErrorMessage>;

  if (isSent) {
    return (
      <div ref={page} className="flex min-h-[calc(100dvh-3rem)] flex-col gap-4 sm:min-h-0">
        <Corner>
          <IconButton icon="back" label="Back" onClick={() => { setSent(0); setSeconds(0); }} />
        </Corner>
        <PageTitle title="Check your email">A link is on its way</PageTitle>
        <Card className="flex flex-col items-center gap-3.5 pt-7 pb-6 text-center sm:bg-transparent sm:p-0!">
          <span className="flex size-16 items-center justify-center rounded-[20px] bg-page text-accent">
            <MailIcon />
          </span>
          <h2 className="text-xl leading-[27px] font-semibold">We sent a link if the account exists</h2>
          <p className="text-[17px] leading-[23px] text-soft">
            Open it within 1 hour to set a new password. It works once. Look in spam if you cannot find it.
          </p>
          <SharedLogIn />
        </Card>
        <div className="mt-auto flex flex-col gap-3 sm:mt-0">
          {problem}
          <p role="status" className="px-1 text-center text-base leading-[22px] text-soft">
            {sent > 1 ? "We sent it again. Use the newest email." : ""}
          </p>
          <ButtonLink href="/log-in">Back to log in</ButtonLink>
          <Button look="second" aria-disabled={busy || seconds > 0} onClick={() => { if (seconds === 0) void send(email); }}>
            {busy ? "Sending" : seconds > 0 ? `Send it again in ${seconds} s` : "Send it again"}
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
      <PageTitle title="Forgot your password?">We will email you a link to set a new one</PageTitle>
      <Card className="sm:bg-transparent sm:p-0!">
        <form method="post" onSubmit={submit} noValidate className="flex flex-col gap-3.5">
          {problem}
          <TextField label="Email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" placeholder="name@example.com" defaultValue={email} {...field("email")} />
          <SendButton state={busy ? "sending" : "ready"} label="Send the link" sendingLabel="Sending" sentLabel="Sent" />
        </form>
      </Card>
      <SharedLogIn />
    </div>
  );
}
