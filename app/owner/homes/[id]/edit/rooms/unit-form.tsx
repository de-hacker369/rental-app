"use client";

import { useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { ErrorMessage } from "@/components/error-message";
import { useWords } from "@/components/language";
import { Switch } from "@/components/list-switch";
import { SendButton } from "@/components/send-button";
import { TextField } from "@/components/text-field";
import { useChecks } from "@/components/use-checks";
import { oldPriceWords } from "@/lib/edit-words";
import { checkFreeFrom, checkRent, checkRoomCount, checkRoomName, readRent, type UnitDraft } from "@/lib/property";
import { roomName, savedRoomName } from "@/lib/visits";
import { money } from "@/lib/words";
import { addRoom, saveUnit } from "../actions";
import { useSave } from "../use-save";

type UnitFormProps = {
  /** A new room, a saved room, or a whole house or apartment. */
  kind: "new" | "room" | "whole";
  start: Omit<UnitDraft, "id">;
  today: string;
  otherNames: string[];
  /** Only for a saved one. */
  id?: string;
  /** Who lives there now. Their rent never changes. */
  tenant?: string | null;
  /** That person did not move in yet: not both have signed. */
  coming?: boolean;
  applicants?: string[];
  oldRent?: number;
};

export function UnitForm({ kind, start, today, otherNames, id, tenant = null, coming = false, applicants = [], oldRent }: UnitFormProps) {
  const words = useWords();
  const { editHome: say, propertyForm, ownerHome, guestHome, costForm, details } = words.t;
  const count = (value: string) => checkRoomCount(value, words);
  const [newId] = useState(() => crypto.randomUUID());
  const [draft, setDraft] = useState(start);
  const { busy, problem, save } = useSave();
  const isNew = kind === "new";
  const { field, checkAll } = useChecks<string>({
    ...(kind === "whole" ? {} : { name: (value) => checkRoomName(value, otherNames.map((other) => roomName(other, words)), words) }),
    ...(tenant ? {} : { rent: (value) => checkRent(value, words), freeFrom: (value) => checkFreeFrom(value, words) }),
    bedrooms: count,
    bathrooms: count,
  });
  const set = (news: Partial<typeof draft>) => setDraft((old) => ({ ...old, ...news }));

  function bind(name: "name" | "rent" | "freeFrom" | "bedrooms" | "bathrooms") {
    const { onChange, onBlur, valid, ...rest } = field(name);
    return {
      ...rest,
      valid: valid && name !== "freeFrom", // a date has its own button on the right
      value: name === "name" ? roomName(draft.name, words) : draft[name],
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
    if (busy || !checkAll(event.currentTarget)) return;
    const sent = { ...draft, name: savedRoomName(draft.name, words) };
    save(() => (isNew ? addRoom({ ...sent, id: newId }) : saveUnit({ ...sent, id })));
  }

  const rent = readRent(draft.rent);
  const priceChanged = oldRent !== undefined && rent !== oldRent && !checkRent(draft.rent);
  const name = kind === "whole" ? null : <TextField label={say.roomName} autoComplete="off" maxLength={100} {...bind("name")} />;
  const freeFrom = <TextField label={guestHome.freeFrom} type="date" {...bind("freeFrom")} />;

  return (
    <form method="post" onSubmit={send} noValidate className="grid items-start gap-4 sm:grid-cols-2">
      {tenant ? (
        <Card className="flex flex-col gap-1.5 pb-5!">
          <h2 className="text-[19px] leading-[26px] font-semibold">{say.rentIs(draft.rent)}</h2>
          <p className="text-[17px] leading-[23px] text-soft">
            {(kind === "whole" ? (coming ? say.keepsHomeFor : say.keepsHome) : coming ? say.keepsRoomFor : say.keepsRoom)(draft.months, tenant)}
          </p>
        </Card>
      ) : (
        <Card className="flex flex-col gap-3.5 pb-5!">
          {name}
          <TextField label={propertyForm.rentMonthTzs} inputMode="numeric" autoComplete="off" hint={priceChanged && applicants.length ? oldPriceWords(oldRent, applicants, words) : undefined} {...bind("rent")} />
          <Choices label={propertyForm.every} name="months" value={draft.months} options={(["3", "6", "12"] as const).map((value) => ({ value, label: value }))} onChange={(months) => set({ months })} />
          {isNew ? <p className="text-[15px] leading-5 text-soft">{say.countsFrom(words.fullDate(today))}</p> : freeFrom}
        </Card>
      )}
      <Card className="flex flex-col gap-3.5 pb-5!">
        {tenant && name}
        <div className="grid grid-cols-2 gap-3">
          <TextField label={ownerHome.bedrooms} inputMode="numeric" autoComplete="off" maxLength={2} {...bind("bedrooms")} />
          <TextField label={ownerHome.bathrooms} inputMode="numeric" autoComplete="off" maxLength={2} {...bind("bathrooms")} />
        </div>
        <Choices
          label={ownerHome.parking}
          name="parking"
          value={draft.parking}
          options={[
            { value: "yes", label: ownerHome.yes },
            { value: "no", label: ownerHome.no },
          ]}
          onChange={(parking) => set({ parking })}
        />
        {isNew && freeFrom}
        {isNew && <Switch label={words.t.listed.label} hint={propertyForm.listHintOn} on={draft.listed} onChange={(listed) => set({ listed })} />}
      </Card>
      <div className="flex flex-col gap-4 sm:col-start-2">
        {problem && <ErrorMessage>{problem}</ErrorMessage>}
        <SendButton state={busy ? "sending" : "ready"} label={isNew ? say.saveRoom : costForm.saveChanges} sendingLabel={details.saving} sentLabel={details.saved} />
      </div>
    </form>
  );
}
