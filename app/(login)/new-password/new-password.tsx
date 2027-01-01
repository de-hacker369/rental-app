"use client";

import { useRouter } from "next/navigation";
import { startTransition, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { BackLink, ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { PageTitle } from "@/components/page-title";
import { PasswordField } from "@/components/password-field";
import { SendButton } from "@/components/send-button";
import { useChecks } from "@/components/use-checks";
import { checkAgain, checkNewPassword } from "@/lib/checks";
import { forgetResetLink, readResetLink } from "@/lib/reset-link";
import { saveNewPassword, type NewPasswordResult } from "../actions";
import { Corner } from "../corner";

type Tokens = { access_token: string; refresh_token: string };

function openLink(link: string | null): { tokens: Tokens; email: string } | null {
  try {
    const tokens: Tokens = JSON.parse(link ?? "");
    // Only to show whose password this is. The server checks the token itself.
    const middle = tokens.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(middle), (letter) => letter.charCodeAt(0));
    const { email } = JSON.parse(new TextDecoder().decode(bytes));
    return email ? { tokens, email } : null;
  } catch {
    return null;
  }
}

const problems = {
  same: "Not saved. Choose a password that is different from the old one.",
  weak: "Not saved. Use at least 10 characters, and type the same password twice.",
  server: "Not saved. This is our fault, not yours. Try again in a few minutes.",
  internet: "Not saved. Check your internet, then try again.",
};

const neverChanges = () => () => {};

export function NewPassword() {
  const router = useRouter();
  // undefined while the server draws the page, because only the browser has the link.
  const link = useSyncExternalStore(neverChanges, readResetLink, () => undefined);
  const { field, checkAll } = useChecks({
    password: checkNewPassword,
    again: (value, form) => checkAgain(value, String(form.get("password") ?? "")),
  });
  const [problem, setProblem] = useState<keyof typeof problems | "expired" | "shared" | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const opened = openLink(link ?? null);

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || !opened) return;
    const form = event.currentTarget;
    setProblem(null);
    if (!checkAll(form)) return;

    const values = new FormData(form);
    sending.current = true;
    setBusy(true);
    startTransition(async () => {
      let result: NewPasswordResult;
      try {
        result = await saveNewPassword(opened.tokens.access_token, opened.tokens.refresh_token, values.get("password"), values.get("again"));
      } catch {
        setProblem("internet");
        sending.current = false;
        setBusy(false);
        return;
      }
      if ("role" in result || result.problem === "log-in") {
        // Saved. Forget the link first, then open the next page.
        forgetResetLink();
        router.replace("role" in result ? `/${result.role}` : "/log-in");
        return;
      }
      if (result.problem === "expired" || result.problem === "shared") forgetResetLink();
      sending.current = false;
      setBusy(false);
      setProblem(result.problem);
    });
  }

  if (link === undefined) {
    return (
      <div className="flex flex-col gap-4">
        <Corner>
          <BackLink href="/log-in" />
        </Corner>
        <PageTitle title="Set a new password" />
        <noscript>Turn on JavaScript in your browser, then open the link again.</noscript>
      </div>
    );
  }

  if (problem === "shared") {
    return (
      <div className="flex flex-col gap-4">
        {/* No Back button here, so the title keeps free of the light and dark button. */}
        <div className="pr-14 sm:pr-0">
          <PageTitle title="This password stays the same">Nothing was changed</PageTitle>
        </div>
        <Card className="flex flex-col gap-4 sm:bg-transparent sm:p-0!">
          <p role="alert" className="text-[17px] leading-[23px]">
            Several testers use this log in, so nobody can change its password here. Ask the person who gave it to you.
          </p>
          <ButtonLink href="/log-in">Back to log in</ButtonLink>
        </Card>
      </div>
    );
  }

  if (!opened || problem === "expired") {
    return (
      <div className="flex flex-col gap-4">
        <Corner>
          <BackLink href="/log-in" />
        </Corner>
        <PageTitle title="Get a new link">This one does not work any more</PageTitle>
        <Card className="flex flex-col gap-4 sm:bg-transparent sm:p-0!">
          <p className="text-[17px] leading-[23px]">
            A link works once, for 1 hour. If you asked for more than one, only the newest works.
          </p>
          <ButtonLink href="/forgot-password">Send a new link</ButtonLink>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Corner>
        <BackLink href="/log-in" />
      </Corner>
      <PageTitle title="Set a new password">
        For <span className="font-semibold break-all text-ink">{opened.email}</span>. Use at least 10 characters.
      </PageTitle>
      <Card className="sm:bg-transparent sm:p-0!">
        <form method="post" onSubmit={send} noValidate className="flex flex-col gap-3.5">
          {problem && <ErrorMessage>{problems[problem]}</ErrorMessage>}
          <input type="hidden" name="username" autoComplete="username" value={opened.email} readOnly />
          <PasswordField label="New password" autoComplete="new-password" {...field("password")} />
          <PasswordField label="Type it again" autoComplete="new-password" {...field("again")} />
          <SendButton state={busy ? "sending" : "ready"} label="Save and log in" sendingLabel="Saving" sentLabel="Saved" />
        </form>
      </Card>
      <p className="px-1 text-base leading-[22px] text-soft">Your other phones and computers will be logged out.</p>
    </div>
  );
}
