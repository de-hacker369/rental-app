"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { ErrorMessage } from "@/components/error-message";
import { useWords } from "@/components/language";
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
import { askVisit, type AskResult } from "./actions";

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
  const words = useWords();
  const { ask } = words.t;
  const router = useRouter();
  // The link is made once and kept with the draft, so trying again never makes a second request.
  const { draft, latest, set, clear } = useDraft(`visit-${unitId ?? token}`, () => ({ token: token ?? newToken(), day: addDays(today, 1), otherDay: "", time: visitTimes[0] as string, name: "", phone: "" }));
  const [state, setState] = useState<SendState>("ready");
  const [problem, setProblem] = useState<Exclude<AskResult, "saved" | "first"> | "unsure" | null>(null);
  const sending = useRef(false);
  const other = draft.day === "other";
  const asGuest = !token && !me;
  const needsPhone = !token && !me?.phone;
  const { field, checkAll } = useChecks({
    otherDay: (value, form) => (form.get("day") === "other" ? checkVisitDay(value, today, words) : undefined),
    name: (value) => (asGuest ? checkName(value, words) : undefined),
    phone: (value) => (needsPhone ? checkPhone(value, words) : undefined),
    agree: (value) => (asGuest ? checkTick(value, words) : undefined),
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
        <Choices label={ask.day} name="day" three value={draft.day} options={[...nextDays(today).map((value) => ({ value, label: words.shortDay(value) })), { value: "other", label: ask.anotherDay }]} onChange={(day) => set({ day })} />
        {other && <TextField label={ask.chooseDay} type="date" min={addDays(today, 1)} max={lastVisitDay(today)} {...bind("otherDay")} />}
        <Choices label={ask.time} name="time" value={draft.time} options={visitTimes.map((value) => ({ value: value as string, label: words.clock(value) }))} onChange={(time) => set({ time })} />
        {asGuest && (
          <>
            <TextField label={ask.name} autoComplete="name" maxLength={100} {...bind("name")} />
            <TextField label={ask.phone} type="tel" autoComplete="tel" maxLength={17} {...bind("phone")} />
            <TickLine {...field("agree")}>{ask.agree}</TickLine>
          </>
        )}
        {!token && me && (
          <div className="flex flex-col gap-3 border-t border-line pt-4">
            <YourAccount me={me} busy={state !== "ready"} onLeave={forgetPerson} />
            {needsPhone && <TextField label={ask.phone} type="tel" autoComplete="tel" maxLength={17} hint={ask.weKeep} {...bind("phone")} />}
            <p className="text-pretty text-[15px] leading-5 text-soft">{ask.ownerSees}</p>
          </div>
        )}
        <div className="flex flex-col gap-3">
          {problem && <ErrorMessage>{ask.problems[problem]}</ErrorMessage>}
          <SendButton state={state} label={problem ? ask.tryAgain : ask.send} sendingLabel={ask.sending} sentLabel={ask.sent} />
          {problem === "gone" && (
            <ButtonLink look="second" href="/homes">
              {ask.otherHomes}
            </ButtonLink>
          )}
          {asGuest && <Demo />}
        </div>
      </Card>
    </form>
  );
}
