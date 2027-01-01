"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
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
import { sentences } from "@/lib/sentences";
import { checkDay, checkPeople, checkTick, lastMoveIn } from "@/lib/visits";
import { sendApplication, type ApplyResult } from "./apply-actions";

const problems: Record<Exclude<ApplyResult, "sent"> | "unsure", string> = {
  form: "Not sent. Look at what you typed, then try again.",
  gone: "Not sent. This home is no longer available.",
  used: "An application was already sent with this link. If it was yours, log in to see the answer.",
  price: "Not sent. The owner changed the price. Look at the new price, then try again.",
  day: "Not sent. The home is not free on that day. Choose another move-in day.",
  owner: "You are logged in as an owner. Log out first, then open this link again.",
  "has home": "Not sent. You already have a home here. First your owner marks that you moved out.",
  already: "You already applied for this home. Open My rent to see the answer.",
  email: "This email already has an account. Tap \"I have an account\" to log in.",
  many: "Too many tries today. Try again tomorrow.",
  "logged out": "Not sent, because you are logged out. Fill in the form, then try again.",
  server: "This is not working right now. This is our fault, not yours. Try again in a few minutes.",
  unsure: "We could not check if this was sent. Check your internet, then try again. It will not be sent twice.",
};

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
  const router = useRouter();
  const { draft, latest, set, clear } = useDraft(`apply-${token}`, () => ({ name: "", phone: "", email: "", moveIn: "", people: "" }));
  const [state, setState] = useState<SendState>("ready");
  const [problem, setProblem] = useState<keyof typeof problems | null>(null);
  const sending = useRef(false);
  const needsPhone = !me?.phone;
  const { field, checkAll } = useChecks({
    name: (value) => (me ? undefined : checkName(value)),
    phone: (value) => (needsPhone ? checkPhone(value) : undefined),
    email: (value) => (me ? undefined : checkEmail(value)),
    password: (value) => (me ? undefined : checkNewPassword(value)),
    moveIn: (value) => checkDay(value, freeFrom, lastMoveIn(freeFrom)),
    people: checkPeople,
    agree: checkTick,
    terms: (value) => (me ? undefined : checkTick(value)),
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
              <h2 className={heading}>Your account</h2>
              <Link href="/log-in?then=apply" onClick={keepPlaceToApply} className="press flex min-h-11 items-center text-[17px] font-semibold text-accent">
                I have an account
              </Link>
            </div>
            <div className="-mt-2 grid gap-4 xl:grid-cols-2">
              <TextField label="Full name" autoComplete="name" maxLength={100} {...bind("name")} />
              <TextField label="Phone number" type="tel" autoComplete="tel" maxLength={17} {...bind("phone")} />
              <TextField label="Email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" placeholder="name@example.com" {...bind("email")} />
              <PasswordField label="Choose a password" autoComplete="new-password" hint="At least 10 characters" {...field("password")} />
            </div>
          </>
        )}
        {me && needsPhone && <TextField label="Phone number" type="tel" autoComplete="tel" maxLength={17} hint="We keep it in your account." {...bind("phone")} />}
        <h2 className={`border-t border-line pt-4 ${heading}`}>Moving in</h2>
        <div className="-mt-1 grid grid-cols-[1.6fr_1fr] gap-3 xl:grid-cols-2 xl:gap-4">
          <TextField label="Move-in day" type="date" min={freeFrom} max={lastMoveIn(freeFrom)} {...bind("moveIn")} />
          <TextField label="People" inputMode="numeric" autoComplete="off" maxLength={2} {...bind("people")} />
        </div>
        <TickLine {...field("agree")}>The owner can see my name and phone number, but never my password.</TickLine>
        {/* Only for a new account. The links open a new tab, so this form stays as it was. */}
        {!me && (
          <TickLine {...field("terms")}>
            <WithLinks words={sentences.agree} className="py-3.5 whitespace-nowrap" />
          </TickLine>
        )}
        <div className="flex flex-col gap-3">
          {problem && <ErrorMessage>{problems[problem]}</ErrorMessage>}
          <SendButton state={state} label={problem ? "Try again" : "Send application"} sendingLabel="Sending" sentLabel="Sent" />
          {!me && <Demo>This is a demo. Use a made-up name, email and phone number.</Demo>}
        </div>
      </Card>
    </form>
  );
}
