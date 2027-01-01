"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { sendPayment } from "@/app/tenant/actions";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { ErrorMessage } from "@/components/error-message";
import { PageTitle } from "@/components/page-title";
import { SendButton, type SendState } from "@/components/send-button";
import { CardPageShapes } from "@/components/skeleton";
import { SureBox } from "@/components/sure-box";
import { TextField } from "@/components/text-field";
import { TopRow } from "@/components/top-row";
import { useChecks } from "@/components/use-checks";
import { whyNoAnswer } from "@/lib/no-answer";
import { checkAmount, checkPaidOn, checkReference, methods, readAmount, type PaymentDraft } from "@/lib/payment";
import { coverage } from "@/lib/rent";
import { lostIfConfirmed, meansStaying } from "@/lib/staying";
import { fullDate, money } from "@/lib/words";
import { ReceiptPhoto, useReceiptPhoto } from "./receipt-photo";

const problems = {
  unsure: "We could not check if this was sent. Try again. It will not be sent twice.",
  loggedOut: "You are logged out, so we could not check if this was sent. Log in again in this tab, then try again. It will not be sent twice.",
  form: "Not sent. Look at what you typed, then try again.",
  waiting: "Not sent. A payment is already waiting for the owner.",
  same: "Not sent. This payment is already recorded. Look at the reference and the date.",
  photo: "Not sent. The photo is gone. Remove it and add it again.",
  ended: "Not sent. You can no longer add payments for this home.",
  cancelled: "Not sent. This home was cancelled a moment ago, and you owe nothing. If you already paid, ask the owner to give it back.",
  wait: "The photo is still on its way. Wait until it finishes, then send.",
  failed: "The photo was not sent. Try it again or remove it, then send.",
};

type PayFormProps = {
  tenancyId: string;
  terms: { start: string; rent: number; monthsPerPayment: number };
  /** What is still to pay now, or for the next period. "leaves": only until the chosen last day. */
  need: { amount: number; dueOn: string; owed: boolean; leaves: boolean };
  /** The last day that the tenant chose. Paying a whole period past it means staying, so the form asks first. */
  leaving: string | null;
  /** The first name. */
  owner: string;
  /** Confirmed money until now. */
  paid: number;
  today: string;
  waiting: boolean;
  /** Payments that are already saved. A form kept from before must not use their ids. */
  used: string[];
  /** The payment that was not received, when this one replaces it. */
  again: string;
  first: Pick<PaymentDraft, "amount" | "method" | "reference" | "paidOn">;
};

/** What was typed stays in this tab, also when the phone closes the page while the tenant takes a photo. */
function readKept(place: string, { tenancyId, used, first }: PayFormProps): PaymentDraft {
  const fresh = { id: crypto.randomUUID(), tenancyId, photo: null, ...first };
  try {
    const kept = JSON.parse(sessionStorage.getItem(place) ?? "null");
    return kept?.id && !used.includes(kept.id) ? { ...fresh, ...kept } : fresh;
  } catch {
    return fresh;
  }
}

const never = () => () => {};

/** The form starts in the browser, because only the browser knows what was typed before. */
export function PayForm(props: PayFormProps) {
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  return inBrowser ? <Form {...props} /> : <CardPageShapes />;
}

function Form(props: PayFormProps) {
  const { tenancyId, terms, need, leaving, owner, paid, today, waiting, again } = props;
  const router = useRouter();
  const place = `payment-${tenancyId}-${again}`;
  const [draft, setDraft] = useState(() => readKept(place, props));
  const latest = useRef(draft);
  const [state, setState] = useState<SendState>("ready");
  const [problem, setProblem] = useState<keyof typeof problems | null>(null);
  const sending = useRef(false);
  const box = useRef<HTMLDialogElement>(null);
  /** The last day in the question. The server can know a newer one than this page. */
  const [asked, setAsked] = useState(leaving);
  /** The amount for which the tenant said "Yes, I am staying". "Try again" does not ask twice. */
  const said = useRef<string | null>(null);
  const { field, checkAll } = useChecks({
    amount: checkAmount,
    reference: (value, form) => checkReference(value, String(form.get("method"))),
    paidOn: (value) => checkPaidOn(value, today),
  });

  function set(news: Partial<PaymentDraft>) {
    latest.current = { ...latest.current, ...news };
    setDraft(latest.current);
    try {
      sessionStorage.setItem(place, JSON.stringify(latest.current));
    } catch {
      // A private window may refuse. The form still works, it only forgets when the tab closes.
    }
  }
  const photo = useReceiptPhoto(tenancyId, draft.photo, (path) => set({ photo: path }));

  if (waiting && state === "ready") {
    return (
      <>
        <TopRow href="/tenant" />
        <PageTitle title="Payment sent">It waits for the owner. You can add another one after the owner answers.</PageTitle>
        <ButtonLink href="/tenant" className="sm:max-w-[400px]">
          Back to my rent
        </ButtonLink>
      </>
    );
  }

  function bind(name: "amount" | "reference" | "paidOn") {
    const { onChange, valid, ...rest } = field(name);
    return {
      ...rest,
      // A date has its own button on the right, and an empty choice needs no tick.
      valid: valid && name !== "paidOn" && draft[name] !== "",
      value: draft[name],
      onChange(event: Parameters<typeof onChange>[0]) {
        set({ [name]: event.target.value });
        onChange(event);
      },
    };
  }

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || state === "sent") return;
    setProblem(null);
    if (!checkAll(event.currentTarget)) return;
    if (photo.now === "sending") return setProblem("wait");
    if (photo.now === "failed") return setProblem("failed");
    const amount = latest.current.amount;
    if (leaving && said.current !== amount && meansStaying(terms, paid, readAmount(amount), leaving)) return box.current?.showModal();
    void send();
  }

  async function send() {
    if (sending.current) return;
    sending.current = true;
    setState("sending");
    try {
      const result = await sendPayment(latest.current, said.current === latest.current.amount);
      if (!result.sent && result.problem === "different") {
        sessionStorage.removeItem(place);
        return router.replace(`/tenant?saved=${result.saved}`); // no tick, and the button stays busy until My rent opens
      }
      setState(result.sent ? "sent" : "ready");
      if (!result.sent && result.problem === "leaving") {
        // This page was open before they chose the day.
        setAsked(result.on);
        box.current?.showModal();
        sending.current = false;
        return;
      }
      if (result.sent) {
        sessionStorage.removeItem(place);
        setTimeout(() => router.replace("/tenant"), 700); // long enough to see the tick
      } else setProblem(result.problem);
    } catch {
      const why = await whyNoAnswer(); // the server may have saved it before the internet failed
      setState("ready");
      setProblem(why);
    }
    sending.current = false;
  }

  // These two are about the photo, so they go away when the photo is fixed.
  const over = (problem === "wait" && photo.now !== "sending") || (problem === "failed" && photo.now !== "failed");
  const shown = over ? null : problem;
  const amount = checkAmount(draft.amount) ? 0 : readAmount(draft.amount);
  const until = amount ? coverage(terms, paid, amount) : null;
  const rest = need.amount - amount;
  const lost = amount && leaving && !meansStaying(terms, paid, amount, leaving) ? lostIfConfirmed(terms, paid, amount, leaving) : 0;
  const amountField = bind("amount");
  const cash = draft.method === "Cash";

  return (
    <>
      <TopRow href="/tenant" />
      <PageTitle title="Record your payment">Pay the owner first, then record it here</PageTitle>
      <form method="post" onSubmit={check} noValidate className="grid items-start gap-4 sm:grid-cols-2">
        <Card className="flex flex-col gap-2">
          <TextField
            label="Amount paid (TZS)"
            inputMode="numeric"
            autoComplete="off"
            {...amountField}
            onBlur={(event) => {
              amountField.onBlur(event);
              if (!Number.isNaN(readAmount(event.target.value))) set({ amount: money(readAmount(event.target.value)) });
            }}
          />
          {until && (
            <div role="status" className="flex flex-col gap-1 text-pretty text-[17px] leading-[23px]">
              {until.paidUntil ? <p className="font-semibold text-accent">{`Covers you until ${fullDate(until.paidUntil)}`}</p> : need.leaves && rest <= 0 && need.owed ? <p className="font-semibold text-accent">This pays all you owe until your last day</p> : rest > 0 && <p className="font-semibold">This is a part of the rent</p>}
              {rest > 0 && <p data-rest>{need.owed ? `After it you still owe TZS\u00a0${money(rest)}. The days late do not stop until all of it is paid.` : `The rest, TZS\u00a0${money(rest)}, is due on ${fullDate(need.dueOn)}.`}</p>}
              {lost > 0 && <p data-lost>{`TZS\u00a0${money(lost)} of this is for the time after your last day, ${fullDate(leaving!)}. It is not refunded.`}</p>}
            </div>
          )}
        </Card>
        <Card className="flex flex-col gap-4 pb-5 sm:col-start-2 sm:row-span-3 sm:row-start-1">
          <Choices label="How did you pay?" name="method" value={draft.method} options={methods.map((value) => ({ value, label: value }))} onChange={(method) => set({ method })} />
          <TextField
            label={cash ? "Payment reference (optional)" : "Payment reference"}
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={100}
            placeholder="For example SAMPLE-1107"
            {...bind("reference")}
          />
          <TextField label="Date paid" type="date" max={today} {...bind("paidOn")} />
          <ReceiptPhoto {...photo} />
        </Card>
        <div className="flex flex-col gap-4">
          {shown && <ErrorMessage>{problems[shown]}</ErrorMessage>}
          <SendButton state={state} label={shown ? "Try again" : "Send to the owner"} sendingLabel="Sending" sentLabel="Sent to the owner" />
        </div>
      </form>
      <SureBox
        ref={box}
        title="Before you send it"
        question={asked === null ? "" : `You told ${owner} that ${asked < today ? "your last day was" : "you leave on"} ${fullDate(asked)}. This pays for the time after that day. Are you staying?`}
        yes="Yes, I am staying"
        onYes={() => {
          said.current = latest.current.amount;
          void send();
        }}
      />
    </>
  );
}
