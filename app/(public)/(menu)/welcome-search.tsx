"use client";

import { useState } from "react";
import { AreaSearch } from "@/components/area-search";
import { Button } from "@/components/button";
import { SelectField } from "@/components/select-field";
import type { AreaNow, Filters } from "@/lib/find-homes";
import { money } from "@/lib/words";

const prices = [100_000, 200_000, 300_000, 500_000, 700_000, 1_000_000];

export function WelcomeSearch({ now }: { now: AreaNow[] }) {
  const [type, setType] = useState<Filters["type"]>("");
  const [max, setMax] = useState(0);
  return (
    <AreaSearch now={now} more={{ type, max }} label="Where do you want to live?" placeholder={now.slice(0, 3).map(({ name }) => name).join(", ")} up className="flex flex-col gap-3">
      <div className="hidden grid-cols-2 gap-3 text-ink sm:grid">
        <SelectField
          label="Type"
          hideLabel
          value={type}
          empty="Any type"
          options={[
            { value: "house", label: "House" },
            { value: "apartment", label: "Apartment" },
            { value: "rooms", label: "Room" },
          ]}
          onChange={(event) => setType(event.target.value as Filters["type"])}
        />
        <SelectField label="Rent a month" hideLabel value={max || ""} empty="Any price" options={prices.map((price) => ({ value: String(price), label: `Up to ${money(price)}` }))} onChange={(event) => setMax(Number(event.target.value))} />
      </div>
      <Button type="submit">Find a home</Button>
    </AreaSearch>
  );
}
