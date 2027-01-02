"use client";

import { useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react";
import { AreaField } from "@/components/area-field";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { ErrorMessage } from "@/components/error-message";
import { useWords } from "@/components/language";
import { SendButton } from "@/components/send-button";
import { TextField } from "@/components/text-field";
import { TickChips } from "@/components/tick-chips";
import { useChecks } from "@/components/use-checks";
import { areas, fullArea, tidyArea } from "@/lib/areas";
import { checkArea, checkFact, checkMapLink, checkPropertyName, findMapLink, nearLabel, nearThings, type DetailsDraft } from "@/lib/property";
import { saveDetails } from "../actions";
import { useSave } from "../use-save";

export function DetailsForm({ start }: { start: DetailsDraft }) {
  const words = useWords();
  const { propertyForm: say, guestHome, costForm, details } = words.t;
  const fact = (value: string) => checkFact(value, words);
  const [draft, setDraft] = useState(start);
  const { busy, problem, save } = useSave();
  const { field, checkAll } = useChecks({ name: (value) => checkPropertyName(value, words), area: (value) => checkArea(value, words), mapLink: (value) => checkMapLink(value, words), water: fact, security: fact });
  const set = (news: Partial<DetailsDraft>) => setDraft((old) => ({ ...old, ...news }));

  function bind(name: "name" | "area" | "mapLink" | "water" | "security") {
    const { onChange, onBlur, valid, ...rest } = field(name);
    return {
      ...rest,
      valid: valid && draft[name] !== "",
      value: draft[name],
      onChange(event: ChangeEvent<HTMLInputElement>) {
        set({ [name]: event.target.value });
        onChange(event);
      },
      onBlur(event: FocusEvent<HTMLInputElement>) {
        onBlur(event);
        if (name === "mapLink") set({ mapLink: findMapLink(event.target.value) });
        // Only after a change: an area that was already saved stays as it is.
        if (name === "area" && draft.area !== start.area) set({ area: tidyArea(event.target.value) });
      },
    };
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!busy && checkAll(event.currentTarget)) save(() => saveDetails(draft));
  }

  return (
    <form method="post" onSubmit={send} noValidate className="grid items-start gap-4 sm:grid-cols-2">
      <Card className="flex flex-col gap-3.5 pb-5!">
        <TextField label={say.name} autoComplete="off" maxLength={100} {...bind("name")} />
        {/* Rooms are rented one by one and a house is rented whole, so one can never become the other. */}
        {draft.type !== "rooms" && (
          <Choices
            label={say.type}
            name="type"
            value={draft.type}
            options={[
              { value: "house", label: say.house },
              { value: "apartment", label: say.apartment },
            ]}
            onChange={(type) => set({ type })}
          />
        )}
        <AreaField label={say.area} list={areas} write={fullArea} openAtOnce maxLength={100} {...bind("area")} />
        <TextField label={say.map} autoComplete="off" autoCapitalize="none" inputMode="url" hint={say.mapHiddenShort} {...bind("mapLink")} />
      </Card>
      <Card className="flex flex-col gap-3.5 pb-5!">
        <TextField label={say.water} autoComplete="off" maxLength={200} {...bind("water")} />
        <Choices
          label={say.meter}
          name="meter"
          value={draft.meter}
          options={[
            { value: "own", label: guestHome.ownMeter },
            { value: "shared", label: say.shared },
          ]}
          onChange={(meter) => set({ meter })}
        />
        <TextField label={say.security} autoComplete="off" maxLength={200} {...bind("security")} />
        <TickChips label={guestHome.near} options={nearThings.map((value) => ({ value, label: nearLabel(value, words) }))} chosen={draft.near} onChange={(near) => set({ near })} />
      </Card>
      <div className="flex flex-col gap-4 sm:col-start-2">
        {problem && <ErrorMessage>{problem}</ErrorMessage>}
        <SendButton state={busy ? "sending" : "ready"} label={costForm.saveChanges} sendingLabel={details.saving} sentLabel={details.saved} />
      </div>
    </form>
  );
}
