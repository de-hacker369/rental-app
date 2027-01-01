"use client";

import { useState } from "react";
import { AreaSearch } from "@/components/area-search";
import { Button } from "@/components/button";
import { useWords } from "@/components/language";
import { SelectField } from "@/components/select-field";
import type { AreaNow, Filters } from "@/lib/find-homes";
import { money } from "@/lib/words";

const prices = [100_000, 200_000, 300_000, 500_000, 700_000, 1_000_000];

export function WelcomeSearch({ now }: { now: AreaNow[] }) {
  const { t } = useWords();
  const [type, setType] = useState<Filters["type"]>("");
  const [max, setMax] = useState(0);
  return (
    <AreaSearch now={now} more={{ type, max }} label={t.where.title} placeholder={now.slice(0, 3).map(({ name }) => name).join(", ")} up className="flex flex-col gap-3">
      <div className="hidden grid-cols-2 gap-3 text-ink sm:grid">
        <SelectField
          label={t.list.type}
          hideLabel
          value={type}
          empty={t.welcome.anyType}
          options={[
            { value: "house", label: t.kinds.house },
            { value: "apartment", label: t.kinds.apartment },
            { value: "rooms", label: t.kinds.rooms },
          ]}
          onChange={(event) => setType(event.target.value as Filters["type"])}
        />
        <SelectField label={t.list.rent} hideLabel value={max || ""} empty={t.welcome.anyPrice} options={prices.map((price) => ({ value: String(price), label: t.welcome.upTo(money(price)) }))} onChange={(event) => setMax(Number(event.target.value))} />
      </div>
      <Button type="submit">{t.welcome.find}</Button>
    </AreaSearch>
  );
}
