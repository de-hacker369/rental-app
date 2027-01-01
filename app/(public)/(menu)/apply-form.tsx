"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { useWords } from "@/components/language";
import { PasswordField } from "@/components/password-field";
import { SendButton, type SendState } from "@/components/send-button";
import { Shape } from "@/components/skeleton";
import { TextField } from "@/components/text-field";
import { TickLine } from "@/components/tick-line";
import { useChecks } from "@/components/use-checks";
import { useDraft, useInBrowser } from "@/components/use-draft";
import { Demo, heading } from "@/components/visit-pieces";
import { YourAccount, type Me } from "@/components/your-account";
import { WithLinks } from "@/components/with-links";
import { keepPlaceToApply } from "@/lib/apply-place";
import { checkEmail, checkName, checkNewPassword, checkPhone } from "@/lib/checks";
import { checkDay, checkPeople, checkTick, lastMoveIn } from "@/lib/visits";
import { sendApplication, type ApplyResult } from "./apply-actions";

type ApplyFormProps = {
  kind: "visit" | "invite";
  token: string;
  /** The price on this page. The owner may have changed it since. */
  rent: number;
  months: number;
  freeFrom: string;
  /** Someone who is logged in keeps their own name, and only adds a phone number when it is missing. */
  me: Me | null;
};

/** The form starts in the browser, because only the browser knows what was typed before. */
export function ApplyForm(props: ApplyFormProps) {
  return useInBrowser() ? <Form {...props} /> : <Shape className="h-[560px] rounded-[22px]" />;
}

function Form({ kind, token, rent, months, freeFrom, me }: ApplyFormProps) {
  const words = useWords();
  const { t } = words;
  const { apply, ask } = t;
  const router = useRouter();
  const { draft, latest, set, clear } = useDraft(`apply-${token}`, () => ({ name: "", phone: "", email: "", moveIn: "", people: "" }));
  const [state, setState] = useState<SendState>("ready");
  const [problem, setProblem] = useState<Exclude<ApplyResult, "sent"> | "unsure" | null>(null);
  const sending = useRef(false);
  const needsPhone = !me?.phone;
  const { field, checkAll } = useChecks({
    name: (value) => (me ? undefined : checkName(value, words)),
    phone: (value) => (needsPhone ? checkPhone(value, words) : undefined),
    email: (value) => (me ? undefined : checkEmail(value, words)),
    password: (value) => (me ? undefined : checkNewPassword(value, words)),
    moveIn: (value) => checkDay(value, freeFrom, lastMoveIn(freeFrom), words),
    people: (value) => checkPeople(value, words),
    agree: (value) => checkTick(value, words),
    terms: (value) => (me ? undefined : checkTick(value, words)),
  });

  function bind(name: keyof typeof draft) {
    const { onChange, valid, ...rest } = field(name);
    return {
      ...rest,
      valid: valid && name !== "moveIn" && name !== "people",
      value: draft[name],
      onChange(event: Parameters<typeof onChange>[0]) {
        set({ [name]: event.target.value });
        onChange(event);
      },
    };
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || state === "sent") return;
    setProblem(null);
    if (!checkAll(event.currentTarget)) return;
    const form = new FormData(event.currentTarget);
    const password = form.get("password"); // never kept in the draft
    const terms = form.get("terms") === "yes";
    sending.current = true;
    setState("sending");
    let result: ApplyResult | "unsure";
    try {
      result = await sendApplication({ ...latest.current, ...(me && { name: "", email: "" }), password, terms, kind, token, rent, months });
    } catch {
      result = "unsure"; // the server may have saved it before the internet failed
    }
    if (result === "sent") {
      clear();
      setState("sent");
      setTimeout(() => router.replace("/tenant"), 700); // long enough to see the tick
      return;
    }
    sending.current = false;
    setState("ready");
    setProblem(result);
    if (result === "price" || result === "logged out") router.refresh();
  }

  return (
    <form method="post" onSubmit={send} noValidate>
      <Card className="flex flex-col gap-4 pb-5">
        {me ? (
          <YourAccount me={me} busy={state !== "ready"} onLeave={() => set({ name: "", phone: "", email: "" })} />
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className={heading}>{t.you.title}</h2>
              <Link href="/log-in?then=apply" onClick={keepPlaceToApply} className="press flex min-h-11 items-center text-[17px] font-semibold text-accent">
                {apply.have}
              </Link>
            </div>
            <div className="-mt-2 grid gap-4 xl:grid-cols-2">
              <TextField label={ask.name} autoComplete="name" maxLength={100} {...bind("name")} />
              <TextField label={ask.phone} type="tel" autoComplete="tel" maxLength={17} {...bind("phone")} />
              <TextField label={t.login.email} type="email" inputMode="email" autoComplete="username" autoCapitalize="none" placeholder="name@example.com" {...bind("email")} />
              <PasswordField label={apply.password} autoComplete="new-password" hint={apply.passwordHint} {...field("password")} />
            </div>
          </>
        )}
        {me && needsPhone && <TextField label={ask.phone} type="tel" autoComplete="tel" maxLength={17} hint={ask.weKeep} {...bind("phone")} />}
        <h2 className={`border-t border-line pt-4 ${heading}`}>{apply.movingIn}</h2>
        <div className="-mt-1 grid grid-cols-[1.6fr_1fr] gap-3 xl:grid-cols-2 xl:gap-4">
          <TextField label={apply.moveIn} type="date" min={freeFrom} max={lastMoveIn(freeFrom)} {...bind("moveIn")} />
          <TextField label={apply.people} inputMode="numeric" autoComplete="off" maxLength={2} {...bind("people")} />
        </div>
        <TickLine {...field("agree")}>{apply.agree}</TickLine>
        {/* Only for a new account. The links open a new tab, so this form stays as it was. */}
        {!me && (
          <TickLine {...field("terms")}>
            <WithLinks words={t.agree} className="py-3.5 whitespace-nowrap" />
          </TickLine>
        )}
        <div className="flex flex-col gap-3">
          {problem && <ErrorMessage>{apply.problems[problem]}</ErrorMessage>}
          <SendButton state={state} label={problem ? ask.tryAgain : apply.send} sendingLabel={ask.sending} sentLabel={ask.sent} />
          {!me && <Demo>{apply.demo}</Demo>}
        </div>
      </Card>
    </form>
  );
}
