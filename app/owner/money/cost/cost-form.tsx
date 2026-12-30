"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/button";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { ErrorMessage } from "@/components/error-message";
import { SelectField } from "@/components/select-field";
import { SendButton } from "@/components/send-button";
import { SureBox } from "@/components/sure-box";
import { TextField } from "@/components/text-field";
import { useChecks } from "@/components/use-checks";
import { checkCostAmount, checkCostDate, checkCostNote, checkHome, type CostDraft } from "@/lib/cost";
import { costTypes } from "@/lib/money";
import type { HomeChoice } from "@/lib/money-data";
import { typeName } from "@/lib/money-words";
import { whyNoAnswer } from "@/lib/no-answer";
import { readAmount } from "@/lib/payment";
import { money } from "@/lib/words";
import { addCost, correctCost, deleteCost, type CostProblem } from "../actions";

const problems = {
  form: "Not saved. Look at the fields, then try again.",
  gone: "Not saved. This cost was deleted, maybe on another phone.",
  loggedOut: "You are logged out, so we could not check if this was saved. Log in, then try again. It will not be saved twice.",
  unsure: "We could not check if this was saved. Try again. It will not be saved twice.",
  unsureDeleted: "We could not check if this was deleted. Try again.",
};

type CostFormProps = {
  homes: HomeChoice[];
  today: string;
  start: Omit<CostDraft, "id">;
  /** The saved cost, or null for a new one. */
  id: string | null;
};

/** Records a cost, or corrects one that is already saved. */
export function CostForm({ homes, today, start, id }: CostFormProps) {
  const [newId] = useState(() => crypto.randomUUID());
  const [draft, setDraft] = useState(start);
  const [busy, startSaving] = useTransition();
  const [doing, setDoing] = useState<"saving" | "deleting">("saving");
  const [problem, setProblem] = useState<keyof typeof problems | null>(null);
  const sending = useRef(false);
  const sure = useRef<HTMLDialogElement>(null);
  const { field, checkAll } = useChecks({ homeId: checkHome, amount: checkCostAmount, on: (value) => checkCostDate(value, today), note: checkCostNote });
  const units = homes.find(({ id }) => id === draft.homeId)?.units ?? [];

  const set = (news: Partial<typeof draft>) => setDraft((old) => ({ ...old, ...news }));
  function bind(name: "amount" | "on" | "note") {
    const checked = field(name);
    return {
      ...checked,
      value: draft[name],
      onChange(event: ChangeEvent<HTMLInputElement>) {
        set({ [name]: event.target.value });
        checked.onChange(event);
      },
    };
  }

  function send(what: typeof doing, action: () => Promise<CostProblem>) {
    if (sending.current) return;
    sending.current = true;
    setDoing(what);
    setProblem(null);
    startSaving(async () => {
      const lost = what === "deleting" ? "unsureDeleted" : "unsure";
      try {
        const { problem } = await action();
        setProblem(problem === "unsure" ? lost : problem);
      } catch (error) {
        unstable_rethrow(error); // it is saved, and the next page opens
        const why = await whyNoAnswer();
        setProblem(why === "unsure" ? lost : why);
      } finally {
        sending.current = false;
      }
    });
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || !checkAll(event.currentTarget)) return;
    send("saving", () => (id ? correctCost({ ...draft, id }) : addCost({ ...draft, id: newId })));
  }

  const home = field("homeId");
  const amount = bind("amount");
  return (
    <form method="post" onSubmit={save} noValidate className="grid items-start gap-4 sm:grid-cols-2">
      <Card className="flex flex-col gap-5 pb-5">
        <SelectField
          label="Property"
          {...home}
          empty={start.homeId ? undefined : "Choose the property"}
          options={homes.map(({ id, name }) => ({ value: id, label: name }))}
          value={draft.homeId}
          onChange={(event) => {
            set({ homeId: event.target.value, unitId: "" });
            home.onChange(event);
          }}
        />
        {units.length > 1 && (
          <SelectField
            label="Room"
            name="unitId"
            empty="The whole property"
            options={units.map(({ id, name }) => ({ value: id, label: name }))}
            value={draft.unitId}
            onChange={(event) => set({ unitId: event.target.value })}
          />
        )}
        <Choices label="Type" name="type" wrap value={draft.type} options={costTypes.map((type) => ({ value: type, label: typeName[type] }))} onChange={(type) => set({ type })} />
      </Card>
      <Card className="flex flex-col gap-5 pb-5">
        <TextField
          label="Amount in TZS"
          inputMode="numeric"
          autoComplete="off"
          {...amount}
          onBlur={(event) => {
            amount.onBlur(event);
            if (!Number.isNaN(readAmount(event.target.value))) set({ amount: money(readAmount(event.target.value)) });
          }}
        />
        <TextField label="Date" type="date" max={today} {...bind("on")} />
        <TextField label="What was it for?" hint="You can leave this empty" autoComplete="off" maxLength={200} {...bind("note")} />
      </Card>
      <div className="flex flex-col gap-4 sm:col-start-2">
        {problem && <ErrorMessage>{problems[problem]}</ErrorMessage>}
        <SendButton state={busy && doing === "saving" ? "sending" : "ready"} label={id ? "Save the changes" : "Save cost"} sendingLabel="Saving" sentLabel="Saved" />
        {id && (
          <Button look="second" aria-haspopup="dialog" aria-disabled={busy} onClick={() => !busy && sure.current?.showModal()}>
            {busy && doing === "deleting" ? "Deleting" : "Delete this cost"}
          </Button>
        )}
        <p className="px-1 text-balance text-[15px] leading-5 text-soft">{id ? "Your profit changes at once. Your tenants never see it." : "You can correct or delete a cost later. Your tenants never see it."}</p>
      </div>
      {id && <SureBox careful ref={sure} question="This cost will be deleted, and your profit goes up by its amount. You cannot undo this." yes="Delete" onYes={() => send("deleting", () => deleteCost(id, start.homeId))} />}
    </form>
  );
}
