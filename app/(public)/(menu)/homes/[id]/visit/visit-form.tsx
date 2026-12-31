"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { ErrorMessage } from "@/components/error-message";
import { SendButton, type SendState } from "@/components/send-button";
import { Shape } from "@/components/skeleton";
import { TextField } from "@/components/text-field";
import { TickLine } from "@/components/tick-line";
import { useChecks } from "@/components/use-checks";
import { useDraft, useInBrowser } from "@/components/use-draft";
import { Demo } from "@/components/visit-pieces";
import { YourAccount, type Me } from "@/components/your-account";
import { checkName, checkPhone } from "@/lib/checks";
import { remember } from "@/lib/remembered";
import { addDays, checkTick, checkVisitDay, lastVisitDay, newToken, nextDays, visitTimes } from "@/lib/visits";
import { shortDay } from "@/lib/words";
import { askVisit, type AskResult } from "./actions";

const problems: Record<Exclude<AskResult, "saved" | "first"> | "unsure", string> = {
  form: "Not sent. Look at what you typed, then try again.",
  day: "Not sent. Choose another day, then try again.",
  gone: "Not sent. This home is no longer available.",
  unknown: "Not sent. This link does not work any more.",
  asked: "You already asked to visit this home with this phone number. Wait for the owner's answer.",
  many: "Too many requests today. Try again tomorrow.",
  owner: "You are logged in as an owner. Log out first to ask as a guest.",
  "logged out": "Not sent, because you are logged out. Fill in the form, then try again.",
  server: "This is not working right now. This is our fault, not yours. Try again in a few minutes.",
  unsure: "We could not check if this was sent. Check your internet, then try again. It will not be sent twice.",
};

type VisitFormProps = {
  home: string;
  today: string;
  /** For a new request. */
  unitId?: string;
  /** For another time, with the same private link. The name and the phone number stay the same. */
  token?: string;
  /** Someone who is logged in keeps their own name, and only adds a phone number when it is missing. */
  me?: Me | null;
};

/** The form starts in the browser, because only the browser knows what was typed before. */
export function VisitForm(props: VisitFormProps) {
  return useInBrowser() ? <Form {...props} /> : <Shape className="h-[480px] rounded-[22px]" />;
}

function Form({ home, today, unitId, token, me = null }: VisitFormProps) {
  const router = useRouter();
  // The link is made once and kept with the draft, so trying again never makes a second request.
  const { draft, latest, set, clear } = useDraft(`visit-${unitId ?? token}`, () => ({ token: token ?? newToken(), day: addDays(today, 1), otherDay: "", time: visitTimes[0] as string, name: "", phone: "" }));
  const [state, setState] = useState<SendState>("ready");
  const [problem, setProblem] = useState<keyof typeof problems | null>(null);
  const sending = useRef(false);
  const other = draft.day === "other";
  const asGuest = !token && !me;
  const needsPhone = !token && !me?.phone;
  const { field, checkAll } = useChecks({
    otherDay: (value, form) => (form.get("day") === "other" ? checkVisitDay(value, today) : undefined),
    name: (value) => (asGuest ? checkName(value) : undefined),
    phone: (value) => (needsPhone ? checkPhone(value) : undefined),
    agree: (value) => (asGuest ? checkTick(value) : undefined),
  });

  function bind(name: "name" | "phone" | "otherDay") {
    const { onChange, valid, ...rest } = field(name);
    return {
      ...rest,
      valid: valid && name !== "otherDay", // a date has its own button on the right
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
    sending.current = true;
    setState("sending");
    const { otherDay, ...values } = latest.current;
    const day = values.day === "other" ? otherDay : values.day;
    let result: AskResult | "unsure";
    try {
      result = await askVisit({ ...values, ...(me && { name: "" }), day, unitId: token ? undefined : unitId });
    } catch {
      result = "unsure"; // the server may have saved it before the internet failed
    }
    if (result === "saved" || result === "first") {
      clear();
      remember({ token: values.token, home, day });
      setState("sent");
      const page = `/visit/${values.token}${result === "first" ? "?first=1" : ""}`;
      setTimeout(() => router.replace(page), 700); // long enough to see the tick
      return;
    }
    sending.current = false;
    setState("ready");
    setProblem(result);
    if (result === "logged out" || (me && needsPhone)) router.refresh(); // a phone number that was added now shows in the account
  }

  /** The next person starts with their own details and their own link. */
  const forgetPerson = () => set({ name: "", phone: "", token: newToken() });

  return (
    <form method="post" onSubmit={send} noValidate>
      <Card className="flex flex-col gap-5 pb-5">
        <Choices label="Day" name="day" three value={draft.day} options={[...nextDays(today).map((value) => ({ value, label: shortDay(value) })), { value: "other", label: "Another day" }]} onChange={(day) => set({ day })} />
        {other && <TextField label="Choose the day" type="date" min={addDays(today, 1)} max={lastVisitDay(today)} {...bind("otherDay")} />}
        <Choices label="Time" name="time" value={draft.time} options={visitTimes.map((value) => ({ value: value as string, label: value }))} onChange={(time) => set({ time })} />
        {asGuest && (
          <>
            <TextField label="Full name" autoComplete="name" maxLength={100} {...bind("name")} />
            <TextField label="Phone number" type="tel" autoComplete="tel" maxLength={17} {...bind("phone")} />
            <TickLine {...field("agree")}>The owner can see my name and phone number.</TickLine>
          </>
        )}
        {!token && me && (
          <div className="flex flex-col gap-3 border-t border-line pt-4">
            <YourAccount me={me} busy={state !== "ready"} onLeave={forgetPerson} />
            {needsPhone && <TextField label="Phone number" type="tel" autoComplete="tel" maxLength={17} hint="We keep it in your account." {...bind("phone")} />}
            <p className="text-pretty text-[15px] leading-5 text-soft">The owner sees your name and phone number.</p>
          </div>
        )}
        <div className="flex flex-col gap-3">
          {problem && <ErrorMessage>{problems[problem]}</ErrorMessage>}
          <SendButton state={state} label={problem ? "Try again" : "Send request"} sendingLabel="Sending" sentLabel="Sent" />
          {problem === "gone" && (
            <ButtonLink look="second" href="/homes">
              See other homes
            </ButtonLink>
          )}
          {asGuest && <Demo />}
        </div>
      </Card>
    </form>
  );
}
