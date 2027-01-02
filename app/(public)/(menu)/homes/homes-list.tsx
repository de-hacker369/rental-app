"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AreaField } from "@/components/area-field";
import { Button, ButtonLink, IconButton } from "@/components/button";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { HomeResult } from "@/components/home-result";
import { Icon } from "@/components/icons";
import { useWords } from "@/components/language";
import { PageTitle } from "@/components/page-title";
import { SelectField } from "@/components/select-field";
import { TickChips } from "@/components/tick-chips";
import { TopLine, TopRow } from "@/components/top-row";
import { areas as allAreas, meantArea } from "@/lib/areas";
import { areasNear, areasNow, countHomes, type Filters, filterHomes, type Listing, lowestRent, noFilters, onlyRooms, readFilters, writeFilters } from "@/lib/find-homes";
import { rememberList, takeSpot } from "@/lib/last-list";
import type { Words } from "@/lib/speak";
import { money } from "@/lib/words";
import { RememberedVisits } from "./remembered-visits";

const kinds = ({ kinds }: Words["t"]): { value: Filters["type"]; label: string }[] => [
  { value: "", label: kinds.all },
  { value: "house", label: kinds.house },
  { value: "apartment", label: kinds.apartment },
  { value: "rooms", label: kinds.rooms },
];
const step = 50_000;

type FilterProps = { homes: Listing[]; filters: Filters; set: (news: Partial<Filters>) => void };

function FilterFields({ homes, filters, set }: FilterProps) {
  const { t } = useWords();
  const now = areasNow(homes);
  const withHomes = now.map(({ name }) => name);
  const areaList = [...withHomes, ...allAreas.filter((area) => !withHomes.includes(area))];
  const [typed, setTyped] = useState(filters.area);
  const [before, setBefore] = useState(filters.area);
  if (before !== filters.area) {
    setBefore(filters.area);
    setTyped(filters.area);
  }
  const apply = (area: string) => set({ area: area.trim() && meantArea(area, areaList) });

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
          label={t.list.search}
          hideLabel
          start="search"
          enterKeyHint="search"
          placeholder={t.list.search}
          maxLength={60}
          value={typed}
          list={typed.trim() ? areaList : withHomes}
          openAtOnce
          onChange={(event) => {
            setTyped(event.target.value);
            if (!event.target.value) apply("");
          }}
          onBlur={() => typed !== filters.area && apply(typed)}
          onChoose={apply}
        />
      </form>
      <Choices label={t.list.type} name="type" wrap value={filters.type} options={kinds(t)} onChange={(type) => set({ type })} />
      {most > least && (
        <label className="flex flex-col gap-1">
          <span className="flex justify-between text-base leading-[22px]">
            <span className="font-semibold">{t.list.rent}</span>
            <span>{filters.max ? t.list.upTo(money(filters.max)) : t.list.any}</span>
          </span>
          <input
            type="range"
            min={least}
            max={most}
            step={step}
            value={filters.max || most}
            aria-valuetext={filters.max ? t.list.upTo(money(filters.max)) : t.list.any}
            onChange={(event) => set({ max: Number(event.target.value) >= most ? 0 : Number(event.target.value) })}
            className="h-11 w-full cursor-pointer accent-teal dark:accent-accent"
          />
        </label>
      )}
      <Choices
        label={t.list.bedrooms}
        name="beds"
        wrap
        value={String(filters.beds)}
        options={["0", "1", "2", "3", "4"].map((value) => ({ value, label: { 0: t.list.anyNumber, 4: "4+" }[value] ?? value }))}
        onChange={(beds) => set({ beds: Number(beds) })}
      />
      <Choices
        label={t.list.paidEvery}
        name="every"
        wrap
        value={String(filters.every)}
        options={["0", "3", "6", "12"].map((value) => ({ value, label: { 0: t.list.anyNumber, 3: t.list.threeMonths }[value] ?? value }))}
        onChange={(every) => set({ every: Number(every) })}
      />
      <TickChips
        label={t.list.must}
        options={[
          { value: "parking", label: t.list.parking },
          { value: "meter", label: t.list.meter },
          { value: "tank", label: t.list.tank },
        ]}
        chosen={filters.must}
        onChange={(must) => set({ must })}
      />
    </>
  );
}

function SortField({ hideLabel, sort, set }: { hideLabel?: boolean; sort: Filters["sort"]; set: FilterProps["set"] }) {
  const { list } = useWords().t;
  return (
    <SelectField
      label={list.sort}
      hideLabel={hideLabel}
      value={sort}
      options={[
        { value: "low", label: list.low },
        { value: "high", label: list.high },
        { value: "soon", label: list.soon },
      ]}
      onChange={(event) => set({ sort: event.target.value as Filters["sort"] })}
    />
  );
}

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
  const words = useWords();
  const { t } = words;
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
  const near = area && !inArea.length ? areasNear(area, homes, words) : [];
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

  // After "Back" the list stands where it was, before anyone sees it.
  useLayoutEffect(() => {
    const y = takeSpot();
    if (y !== null) window.scrollTo(0, y);
  }, []);

  const top = useRef<HTMLDivElement>(null);
  const shown = useRef(open);
  useEffect(() => {
    if (shown.current === open) return;
    shown.current = open;
    window.scrollTo(0, 0);
    if (matchMedia("(max-width: 56.24rem)").matches) top.current?.querySelector<HTMLElement>(open ? "[data-filters] h1" : "[data-list] h1")?.focus({ preventScroll: true });
  }, [open]);

  const rooms = onlyRooms(found);
  const number = countHomes(found);
  const about =
    !homes.length || (area && !inArea.length)
      ? t.list.nothingHere
      : !number
        ? t.list.nothing
        : area
          ? t.list.from(number, rooms, money(lowestRent(found)))
          : chosen || filters.type
            ? t.list.match(number, rooms)
            : t.list.free(number, rooms);

  return (
    <div ref={top} className="grid gap-4 lg:grid-cols-[300px_1fr] lg:gap-5">
      {!!homes.length && (
        <div data-filters className={`flex-col gap-4 lg:sticky lg:top-[108px] lg:flex lg:max-h-[calc(100dvh-124px)] lg:self-start lg:overflow-y-auto lg:rounded-[22px] ${open ? "flex" : "hidden"}`}>
          <div className="flex flex-col gap-4 lg:hidden">
            <TopLine back={<IconButton icon="back" label={t.common.back} onClick={() => write(address(filters, false))} />} />
            <PageTitle title={t.list.filters} />
          </div>
          <Card className="flex flex-col gap-5 pb-5!">
            <FilterFields homes={homes} filters={filters} set={set} />
            <div className="lg:hidden">
              <SortField sort={filters.sort} set={set} />
            </div>
          </Card>
          <div className="flex flex-col gap-3 lg:hidden">
            <Button onClick={() => write(address(filters, false))}>{found.length ? t.list.show(number, rooms) : t.list.nothing}</Button>
            <Button look="second" onClick={clear}>
              {t.list.clear}
            </Button>
          </div>
        </div>
      )}
      <div data-list className={`min-w-0 flex-col gap-4 lg:col-start-2 lg:flex ${open ? "hidden" : "flex"} ${homes.length ? "" : "lg:col-span-2 lg:col-start-1"}`}>
        <div className="lg:hidden">
          <TopRow href={area ? "/where" : "/"} />
        </div>
        <div className="flex items-start justify-between gap-3">
          <PageTitle title={area ? t.list.titleIn(area) : t.list.title}>
            <span role="status">{about}</span>
          </PageTitle>
          {!!homes.length && (
            <button type="button" onClick={() => write(address(filters, true), "pushState")} className="press flex h-12 shrink-0 cursor-pointer items-center gap-2 rounded-[13px] border border-field bg-card px-3.5 text-base font-medium lg:hidden">
              <Icon name="filter" />
              <span className="pt-1">{chosen ? t.list.filtersOn(chosen) : t.list.filters}</span>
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
            <Choices label={t.list.type} hideLabel name="kind" wrap value={filters.type} options={kinds(t)} onChange={(type) => set({ type })} />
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
              <h2 className="text-[19px] leading-[26px] font-semibold">{!homes.length ? t.list.noneToday : area && !inArea.length ? t.list.noneIn(area) : t.list.noMatch}</h2>
              {near.length > 0 && <p className="pt-1 text-[17px] leading-[23px] text-soft">{t.list.close}</p>}
            </Card>
            {area && !inArea.length && <NearRows title={near.length ? t.list.near(area) : t.where.now} rows={near.length ? near : areasNow(homes, words).slice(0, 4)} />}
            {!!homes.length &&
              (area && !inArea.length ? (
                <ButtonLink look="second" href="/homes" className="sm:max-w-[320px]">
                  {t.list.seeAll}
                </ButtonLink>
              ) : (
                <Button look="second" onClick={clear} className="sm:max-w-[320px]">
                  {t.list.clear}
                </Button>
              ))}
          </>
        )}
      </div>
    </div>
  );
}
