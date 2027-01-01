"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AreaField } from "@/components/area-field";
import { Button, ButtonLink, IconButton } from "@/components/button";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { HomeResult } from "@/components/home-result";
import { Icon } from "@/components/icons";
import { PageTitle } from "@/components/page-title";
import { SelectField } from "@/components/select-field";
import { TickChips } from "@/components/tick-chips";
import { TopLine, TopRow } from "@/components/top-row";
import { areas as allAreas, meantArea } from "@/lib/areas";
import { areasNear, areasNow, countHomes, type Filters, filterHomes, homesWords, type Listing, lowestRent, noFilters, readFilters, writeFilters } from "@/lib/find-homes";
import { rememberList } from "@/lib/last-list";
import { money } from "@/lib/words";
import { RememberedVisits } from "./remembered-visits";

const kinds: { value: Filters["type"]; label: string }[] = [
  { value: "", label: "All" },
  { value: "house", label: "House" },
  { value: "apartment", label: "Apartment" },
  { value: "rooms", label: "Room" },
];
const step = 50_000;

type FilterProps = { homes: Listing[]; filters: Filters; set: (news: Partial<Filters>) => void };

function FilterFields({ homes, filters, set }: FilterProps) {
  const now = areasNow(homes);
  const withHomes = now.map(({ name }) => name);
  const list = [...withHomes, ...allAreas.filter((area) => !withHomes.includes(area))];
  const [typed, setTyped] = useState(filters.area);
  const [before, setBefore] = useState(filters.area);
  if (before !== filters.area) {
    setBefore(filters.area);
    setTyped(filters.area);
  }
  const apply = (area: string) => set({ area: area.trim() && meantArea(area, list) });

  const rents = homes.map(({ rent }) => rent);
  const least = Math.ceil(Math.min(...rents) / step) * step;
  const most = Math.ceil(Math.max(...rents) / step) * step;

  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          apply(typed);
        }}
      >
        <AreaField
          label="Search by area"
          hideLabel
          start="search"
          enterKeyHint="search"
          placeholder="Search by area"
          maxLength={60}
          value={typed}
          list={typed.trim() ? list : withHomes}
          openAtOnce
          onChange={(event) => {
            setTyped(event.target.value);
            if (!event.target.value) apply("");
          }}
          onBlur={() => typed !== filters.area && apply(typed)}
          onChoose={apply}
        />
      </form>
      <Choices label="Type" name="type" wrap value={filters.type} options={kinds} onChange={(type) => set({ type })} />
      {most > least && (
        <label className="flex flex-col gap-1">
          <span className="flex justify-between text-base leading-[22px]">
            <span className="font-semibold">Rent a month</span>
            <span>{filters.max ? `up to ${money(filters.max)}` : "any"}</span>
          </span>
          <input
            type="range"
            min={least}
            max={most}
            step={step}
            value={filters.max || most}
            aria-valuetext={filters.max ? `up to ${money(filters.max)}` : "any"}
            onChange={(event) => set({ max: Number(event.target.value) >= most ? 0 : Number(event.target.value) })}
            className="h-11 w-full cursor-pointer accent-teal dark:accent-accent"
          />
        </label>
      )}
      <Choices
        label="Bedrooms"
        name="beds"
        wrap
        value={String(filters.beds)}
        options={["0", "1", "2", "3", "4"].map((value) => ({ value, label: { 0: "Any", 4: "4+" }[value] ?? value }))}
        onChange={(beds) => set({ beds: Number(beds) })}
      />
      <Choices
        label="Paid every"
        name="every"
        wrap
        value={String(filters.every)}
        options={["0", "3", "6", "12"].map((value) => ({ value, label: { 0: "Any", 3: "3 months" }[value] ?? value }))}
        onChange={(every) => set({ every: Number(every) })}
      />
      <TickChips
        label="Must have"
        options={[
          { value: "parking", label: "Parking" },
          { value: "meter", label: "Own meter" },
          { value: "tank", label: "Water tank" },
        ]}
        chosen={filters.must}
        onChange={(must) => set({ must })}
      />
    </>
  );
}

const SortField = ({ hideLabel, sort, set }: { hideLabel?: boolean; sort: Filters["sort"]; set: FilterProps["set"] }) => (
  <SelectField
    label="Sort"
    hideLabel={hideLabel}
    value={sort}
    options={[
      { value: "low", label: "Lowest rent first" },
      { value: "high", label: "Highest rent first" },
      { value: "soon", label: "Free first" },
    ]}
    onChange={(event) => set({ sort: event.target.value as Filters["sort"] })}
  />
);

function NearRows({ title, rows }: { title: string; rows: ReturnType<typeof areasNow> }) {
  if (!rows.length) return null;
  return (
    <>
      <h2 className="px-1 pt-1 text-[19px] leading-[26px] font-semibold">{title}</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {rows.map(({ name, words, photo }) => (
          <li key={name}>
            <Link href={writeFilters({ area: name })} className="press flex items-center gap-4 rounded-[20px] bg-card p-2.5 pr-4">
              <span className="relative h-[68px] w-20 shrink-0 overflow-hidden rounded-[14px] bg-bar">{photo && <Image src={photo} alt="" fill sizes="80px" className="object-cover" />}</span>
              <span className="min-w-0 grow">
                <span className="block text-[17px] leading-[23px] font-semibold wrap-anywhere">{name}</span>
                <span className="block text-[15px] leading-5 text-soft">{words}</span>
              </span>
              <span className="text-accent">
                <Icon name="next" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function HomesList({ homes }: { homes: Listing[] }) {
  const arrived = useSearchParams().toString();
  // The address answers a moment after a tap. Until then we use what we wrote, so two quick taps both count.
  const [written, setWritten] = useState<string | null>(null);
  useEffect(() => {
    if (new URLSearchParams(location.search).toString() === arrived) setWritten(null);
  }, [arrived]);
  const params = new URLSearchParams(written ?? arrived);
  const filters = readFilters(params);
  const open = params.get("filters") === "1"; // on a phone the filters are a page of their own
  const found = filterHomes(homes, filters);
  const { area } = filters;
  const inArea = filterHomes(homes, { ...noFilters, area });
  const near = area && !inArea.length ? areasNear(area, homes) : [];
  const chosen = [filters.max, filters.beds, filters.every].filter(Boolean).length + filters.must.length;

  const address = (next: Filters, stay: boolean) => {
    const link = writeFilters(next);
    return stay ? `${link}${link.includes("?") ? "&" : "?"}filters=1` : link;
  };
  // Only the address changes, so nothing loads again and it works without internet.
  const write = (link: string, how: "replaceState" | "pushState" = "replaceState") => {
    history[how](null, "", link);
    setWritten(link.split("?")[1] ?? "");
  };
  const set = (news: Partial<Filters>) => write(address({ ...filters, ...news }, open));
  const clear = () => write(address({ ...noFilters, sort: filters.sort }, open));

  const top = useRef<HTMLDivElement>(null);
  const shown = useRef(open);
  useEffect(() => {
    if (shown.current === open) return;
    shown.current = open;
    window.scrollTo(0, 0);
    if (matchMedia("(max-width: 56.24rem)").matches) top.current?.querySelector<HTMLElement>(open ? "[data-filters] h1" : "[data-list] h1")?.focus({ preventScroll: true });
  }, [open]);

  const words = !homes.length || (area && !inArea.length) ? "Nothing free here today" : found.length ? (area ? `${homesWords(found)}, from ${money(lowestRent(found))} a month` : chosen || filters.type ? `${homesWords(found)} ${countHomes(found) === 1 ? "matches" : "match"}` : `${homesWords(found)} free`) : "Nothing matches";

  return (
    <div ref={top} className="grid gap-4 lg:grid-cols-[300px_1fr] lg:gap-5">
      {!!homes.length && (
        <div data-filters className={`flex-col gap-4 lg:sticky lg:top-[108px] lg:flex lg:max-h-[calc(100dvh-124px)] lg:self-start lg:overflow-y-auto lg:rounded-[22px] ${open ? "flex" : "hidden"}`}>
          <div className="flex flex-col gap-4 lg:hidden">
            <TopLine back={<IconButton icon="back" label="Back" onClick={() => write(address(filters, false))} />} />
            <PageTitle title="Filters" />
          </div>
          <Card className="flex flex-col gap-5 pb-5!">
            <FilterFields homes={homes} filters={filters} set={set} />
            <div className="lg:hidden">
              <SortField sort={filters.sort} set={set} />
            </div>
          </Card>
          <div className="flex flex-col gap-3 lg:hidden">
            <Button onClick={() => write(address(filters, false))}>{found.length ? `Show ${homesWords(found)}` : "Nothing matches"}</Button>
            <Button look="second" onClick={clear}>
              Clear all
            </Button>
          </div>
        </div>
      )}
      <div data-list className={`min-w-0 flex-col gap-4 lg:col-start-2 lg:flex ${open ? "hidden" : "flex"} ${homes.length ? "" : "lg:col-span-2 lg:col-start-1"}`}>
        <div className="lg:hidden">
          <TopRow href={area ? "/where" : "/"} />
        </div>
        <div className="flex items-start justify-between gap-3">
          <PageTitle title={area ? `Homes in ${area}` : "Modern living in Dar"}>
            <span role="status">{words}</span>
          </PageTitle>
          {!!homes.length && (
            <button type="button" onClick={() => write(address(filters, true), "pushState")} className="press flex h-12 shrink-0 cursor-pointer items-center gap-2 rounded-[13px] border border-field bg-card px-3.5 text-base font-medium lg:hidden">
              <Icon name="filter" />
              <span className="pt-1">{chosen ? `Filters (${chosen})` : "Filters"}</span>
            </button>
          )}
          {found.length > 1 && (
            <div className="hidden shrink-0 lg:block">
              <SortField hideLabel sort={filters.sort} set={set} />
            </div>
          )}
        </div>
        <RememberedVisits />
        {!!homes.length && (
          <div className="lg:hidden">
            <Choices label="Type" hideLabel name="kind" wrap value={filters.type} options={kinds} onChange={(type) => set({ type })} />
          </div>
        )}
        {found.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {found.map((home, i) => (
              <li key={home.id}>
                <HomeResult home={home} first={i === 0} onOpen={() => rememberList(address(filters, false))} />
              </li>
            ))}
          </ul>
        )}
        {!found.length && (
          <>
            <Card>
              <h2 className="text-[19px] leading-[26px] font-semibold">{!homes.length ? "No homes are free today" : area && !inArea.length ? `No homes in ${area} now` : "No home matches"}</h2>
              {near.length > 0 && <p className="pt-1 text-[17px] leading-[23px] text-soft">These areas are close to it.</p>}
            </Card>
            {area && !inArea.length && <NearRows title={near.length ? `Near ${area}` : "Areas with homes now"} rows={near.length ? near : areasNow(homes).slice(0, 4)} />}
            {!!homes.length &&
              (area && !inArea.length ? (
                <ButtonLink look="second" href="/homes" className="sm:max-w-[320px]">
                  See all of Dar es Salaam
                </ButtonLink>
              ) : (
                <Button look="second" onClick={clear} className="sm:max-w-[320px]">
                  Clear all
                </Button>
              ))}
          </>
        )}
      </div>
    </div>
  );
}
