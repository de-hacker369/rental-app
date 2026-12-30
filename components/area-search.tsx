"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { areas as allAreas, meantArea } from "@/lib/areas";
import { writeFilters, type AreaNow, type Filters } from "@/lib/find-homes";
import { AreaField } from "./area-field";

type AreaSearchProps = {
  now: AreaNow[];
  /** More choices, such as the type. They go into the address too. */
  more?: Partial<Filters>;
  label: string;
  hideLabel?: boolean;
  placeholder?: string;
  up?: boolean;
  className?: string;
  children?: ReactNode;
};

/** Type an area, or choose one. Areas with free homes show how many. */
export function AreaSearch({ now, more, children, className = "", ...field }: AreaSearchProps) {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const withHomes = now.map(({ name }) => name);
  const list = [...withHomes, ...allAreas.filter((area) => !withHomes.includes(area))];
  const go = (area: string) => router.push(writeFilters({ ...more, area: area.trim() && meantArea(area, list) }));

  return (
    <form
      action="/homes"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        go(typed);
      }}
      className={className}
    >
      <AreaField
        {...field}
        name="area"
        start="search"
        enterKeyHint="search"
        maxLength={60}
        value={typed}
        list={typed.trim() ? list : withHomes}
        words={(area) => now.find(({ name }) => name === area)?.words}
        openAtOnce
        onChange={(event) => setTyped(event.target.value)}
        onChoose={children ? undefined : go}
      />
      {children}
    </form>
  );
}
