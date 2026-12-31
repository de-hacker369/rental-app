"use client";

import { useRef, useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react";
import { cancelTenancy, changeContract, signContract, type ContractProblem } from "@/app/contract-actions";
import { checkCancelReason, checkStart, type ContractForm } from "@/lib/contract-form";
import { checkRent, readRent } from "@/lib/property";
import { money } from "@/lib/words";
import { Send, useAnswer } from "./answer";
import { Card } from "./cards";
import { Choices } from "./choices";
import { SendButton } from "./send-button";
import { SureBox } from "./sure-box";
import { TextArea } from "./text-area";
import { TextField } from "./text-field";
import { useChecks } from "./use-checks";

const problems: Record<ContractProblem, string> = {
  form: "Not saved. Look at the fields, then try again.",
  same: "Nothing is different yet. Change the start day, the rent or the months first.",
  day: "Not changed. The home is not free on this day. Choose a later one.",
  loggedOut: "You are logged out. Log in, then try again.",
  unsure: "We could not check if this was saved. Try again. It will not be saved twice.",
};

/** A signature: this button, and a yes to "Are you sure?". */
export function SignButton({ contractId, label = "Sign" }: { contractId: string; label?: string }) {
  const { answer, busy, message } = useAnswer(problems);
  const box = useRef<HTMLDialogElement>(null);
  return (
    <div className="flex flex-col gap-3">
      {message}
      <Send label={label} busyLabel="Signing" busy={busy("sign")} onClick={() => box.current?.showModal()} />
      <SureBox ref={box} question="This is your signature. You cannot take it back." yes="Sign" onYes={() => answer("sign", () => signContract(contractId))} />
    </div>
  );
}

type CancelFormProps = { tenancyId: string; signed: boolean; title: string; hint: string; label: string; question: string };

/** The reason, and a careful "Are you sure?". */
export function CancelForm({ tenancyId, signed, title, hint, label, question }: CancelFormProps) {
  const { answer, busy, message } = useAnswer(problems);
  const { field, checkAll } = useChecks({ reason: checkCancelReason });
  const box = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const { onChange, ...rest } = field("reason");
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!busy("cancel") && checkAll(event.currentTarget)) box.current?.showModal();
  }
  return (
    <Card className="pb-5">
      <form method="post" onSubmit={send} noValidate className="flex flex-col gap-4">
        {message}
        <TextArea
          label={title}
          hint={hint}
          value={reason}
          {...rest}
          onChange={(event) => {
            setReason(event.target.value);
            onChange(event);
          }}
        />
        <Send type="submit" look="second" label={label} busyLabel="Saving" busy={busy("cancel")} />
      </form>
      {/* "Cancel" next to "Cancel this move-in" would confuse, so this box says Yes and No. */}
      <SureBox careful ref={box} question={question} yes="Yes, cancel it" no="No, keep it" onYes={() => answer("cancel", () => cancelTenancy(tenancyId, reason, signed))} />
    </Card>
  );
}

/** The owner can change these three until the tenant signs. */
export function ChangeForm({ contractId, start, first }: { contractId: string; start: ContractForm; first: string }) {
  const { answer, busy, message } = useAnswer(problems);
  const { field, checkAll } = useChecks({ start: (value) => checkStart(value, first), rent: checkRent });
  const [form, setForm] = useState(start);
  const set = (news: Partial<ContractForm>) => setForm((old) => ({ ...old, ...news }));
  function bind(name: "start" | "rent") {
    const { onChange, onBlur, valid, ...rest } = field(name);
    return {
      ...rest,
      valid: valid && name === "rent", // a date has its own button on the right
      value: form[name],
      onChange(event: ChangeEvent<HTMLInputElement>) {
        set({ [name]: event.target.value });
        onChange(event);
      },
      onBlur(event: FocusEvent<HTMLInputElement>) {
        onBlur(event);
        const amount = readRent(event.target.value);
        if (name === "rent" && !Number.isNaN(amount)) set({ rent: money(amount) });
      },
    };
  }
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checkAll(event.currentTarget)) answer("change", () => changeContract(contractId, form));
  }
  return (
    <Card className="pb-5">
      <form method="post" onSubmit={send} noValidate className="flex flex-col gap-5">
        {message}
        <TextField label="Start day" type="date" min={first} {...bind("start")} />
        <TextField label="Rent a month (TZS)" inputMode="numeric" autoComplete="off" {...bind("rent")} />
        <Choices label="Pays every" name="months" value={form.months} options={["3", "6", "12"].map((value) => ({ value, label: `${value} months` }))} onChange={(months) => set({ months })} />
        <SendButton state={busy("change") ? "sending" : "ready"} label="Make the new contract" sendingLabel="Saving" sentLabel="Saved" />
      </form>
    </Card>
  );
}
