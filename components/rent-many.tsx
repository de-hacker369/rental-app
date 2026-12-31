"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Home, RentRow } from "@/lib/homes";
import { boxState, boxWords, type BoxState } from "@/lib/home-words";
import type { Findable } from "@/lib/menu-facts";
import { count, firstName } from "@/lib/words";
import { ChoiceSwitch } from "./choice-switch";
import { FindBox } from "./find-box";
import { Fold } from "./fold";
import { Icon } from "./icons";
import { keepLastTwoTogether } from "./page-title";
import { amountWords, CountCircle, RowButton, rowHref, stateWords, UnitBox, UnitKey } from "./rent-pieces";

/** One line for each tenant. On a phone the whole line opens the tenant, on a computer there is a button. */
function Rows({ rows }: { rows: RentRow[] }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((row) => {
        const late = row.group === "owes";
        return (
          <li key={row.id}>
            <Link href={rowHref(row)} className="press flex justify-between gap-3 py-3 lg:hidden">
              <span className="min-w-0">
                <span className="block text-[17px] leading-[23px] font-semibold wrap-anywhere">{row.name}</span>
                <span className="block text-[15px] leading-5 text-soft">{keepLastTwoTogether(row.place)}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-[17px] leading-[23px] font-semibold">{amountWords(row)}</span>
                <span className={`block text-[15px] leading-5 ${late ? "font-medium text-late" : "text-soft"}`}>{stateWords(row)}</span>
              </span>
            </Link>
            {/* On a small computer screen the place sits under the name, and the amount under how late. */}
            <div className="hidden min-h-[60px] grid-cols-[minmax(0,1fr)_104px_112px] items-center gap-x-3 py-2 text-[17px] leading-[23px] lg:grid xl:grid-cols-[minmax(0,1fr)_104px_92px_122px]">
              <span className="row-span-2 wrap-anywhere xl:row-span-1">
                <strong className="font-semibold max-xl:block">{row.name}</strong> <span className="text-soft">{keepLastTwoTogether(row.place)}</span>
              </span>
              <span className={`max-xl:text-right ${late ? "font-medium text-late" : "text-soft"}`}>{stateWords(row)}</span>
              <span className="text-right font-semibold max-xl:col-start-2 max-xl:row-start-2">{amountWords(row)}</span>
              <span className="max-xl:col-start-3 max-xl:row-span-2 max-xl:row-start-1">
                <RowButton row={row} />
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Group({ title, rows, first, more, children }: { title: string; rows: RentRow[]; first: number; more: (left: number) => string; children?: ReactNode }) {
  const left = rows.length - first;
  return (
    <section>
      <h2 className="flex items-center gap-2.5 border-b border-line pb-2.5 text-[19px] leading-[26px] font-semibold">
        {title} <CountCircle>{rows.length}</CountCircle>
      </h2>
      {left > 0 ? (
        <>
          <div className="lg:hidden">
            <Rows rows={rows.slice(0, first)} />
            <Fold words={more(left)} className="-mx-2 pb-1">
              <Rows rows={rows.slice(first)} />
            </Fold>
          </div>
          <div className="hidden lg:block">
            <Rows rows={rows} />
          </div>
        </>
      ) : (
        <Rows rows={rows} />
      )}
      {children}
    </section>
  );
}

type Line = { key: string; name: string; href: string; units: { id: string; says: string; state: BoxState; href: string }[] };

/** One line for each property with rooms or flats. All single houses share the last line. */
function toLines(homes: Home[]): Line[] {
  const units = (home: Home) =>
    home.units.map((unit) => {
      const place = home.units.length > 1 || home.type === "rooms" ? unit.name : home.name;
      const state = boxState(unit);
      return {
        id: unit.id,
        state,
        says: unit.tenant ? `${place}, ${firstName(unit.tenant.name)}, ${boxWords[state].toLowerCase()}` : unit.coming ? `${place}, ${firstName(unit.coming.name)}, waiting for a signature` : `${place}, empty`,
        href: unit.tenant ? `/owner/tenants/${unit.tenant.id}` : unit.coming ? unit.coming.href : `/owner/homes/${home.id}`,
      };
    });
  const single = homes.filter((home) => home.type !== "rooms" && home.units.length === 1);
  const lines = homes.filter((home) => !single.includes(home)).map((home) => ({ key: home.id, name: home.name, href: `/owner/homes/${home.id}`, units: units(home) }));
  if (single.length === 1) lines.push({ key: single[0].id, name: single[0].name, href: `/owner/homes/${single[0].id}`, units: units(single[0]) });
  if (single.length > 1) lines.push({ key: "single", name: `${single.length} single houses`, href: "/owner/homes", units: single.flatMap(units) });
  return lines;
}

function Boxes({ homes }: { homes: Home[] }) {
  const lines = toLines(homes);
  return (
    <section data-boxes className="rounded-[22px] bg-card px-5 pt-5 pb-4 lg:sticky lg:top-4 lg:self-start">
      <h2 className="text-[19px] leading-[26px] font-semibold">All your homes</h2>
      <p className="pb-3 text-base leading-[22px] text-soft">
        <span className="lg:hidden">One box is one room, flat or house. Tap a home to open it.</span>
        <span className="hidden lg:inline">One box is one room, flat or house. Tap it.</span>
      </p>
      <ul className="divide-y divide-line border-y border-line">
        {lines.map(({ key, name, href, units }) => (
          <li key={key}>
            {/* A phone and a tablet: the boxes are too small for a finger, so the whole line opens the home. */}
            <Link href={href} className="press grid min-h-[52px] grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)_auto] items-center gap-3 py-2.5 lg:hidden">
              <span className="pt-0.5 text-[17px] leading-[22px] font-medium wrap-anywhere">{name}</span>
              <span className="flex flex-wrap gap-1.5">
                {units.map(({ id, state, says }) => (
                  <span key={id}>
                    <UnitBox state={state} />
                    <span className="sr-only">{says}. </span>
                  </span>
                ))}
              </span>
              <span className="text-accent">
                <Icon name="next" />
              </span>
            </Link>
            <div className="hidden pt-3 pb-2 lg:block">
              <h3 className="text-[17px] leading-[22px] font-medium wrap-anywhere">{name}</h3>
              <ul className="-mx-1.5 flex flex-wrap">
                {units.map(({ id, state, says, href }) => (
                  <li key={id}>
                    <Link href={href} title={says} className="press flex size-11 items-center justify-center rounded-[13px]">
                      <UnitBox state={state} className="size-8" />
                      <span className="sr-only">{says}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
      <div className="pt-3.5">
        <UnitKey states={lines.flatMap(({ units }) => units.map(({ state }) => state))} />
      </div>
    </section>
  );
}

type RentManyProps = { homes: Home[]; owes: RentRow[]; confirm: RentRow[]; paid: RentRow[]; soon: RentRow[]; find: Findable[]; title: ReactNode };

/** More than 10 tenants: who needs an answer first, and one box for each room. */
export function RentMany({ homes, owes, confirm, paid, soon, find, title }: RentManyProps) {
  const need = owes.length + confirm.length;
  const all = need + paid.length + soon.length;
  const [show, setShow] = useState<"need" | "paid" | "all">("need");
  const [homeId, setHomeId] = useState("");
  const of = (rows: RentRow[]) => rows.filter((row) => !homeId || row.homeId === homeId);
  const card = "flex flex-col gap-5 rounded-[22px] bg-card px-5 pt-5 pb-4 lg:px-6";
  const nothing = <p className="text-[17px] leading-[23px] text-soft">Nobody in this list.</p>;
  const paidWords = (rows: RentRow[]) => `${count(rows.length, "tenant")} paid, nothing to do`;
  const [o, c, p, s] = [owes, confirm, paid, soon].map(of);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        {title}
        <div className="hidden flex-wrap gap-3 lg:flex">
          <span className="relative">
            <select aria-label="Which home" value={homeId} onChange={(event) => setHomeId(event.target.value)} className="h-14 max-w-[230px] cursor-pointer appearance-none truncate rounded-[18px] bg-card pt-1 pr-11 pl-4 text-[17px] font-semibold text-accent">
              <option value="">All {homes.length} homes</option>
              {homes.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-accent">
              <Icon name="open" />
            </span>
          </span>
          <ChoiceSwitch
            label="Show"
            choices={[
              { key: "need", words: `Needs you ${need}` },
              { key: "paid", words: `Paid ${paid.length}` },
              { key: "all", words: `All ${all}` },
            ]}
            chosen={show}
            onChoose={setShow}
          />
        </div>
      </div>
      <FindBox list={find} className="lg:hidden" />

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1.75fr_1fr]">
        {/* A phone: the boxes, then the people. The choices above are only on a computer. */}
        <div className="flex flex-col gap-4 lg:hidden">
          <Boxes homes={homes} />
          {owes.length > 0 && (
            <div className={card}>
              <Group title="Owes rent" rows={owes} first={3} more={(left) => `${left} more ${left === 1 ? "owes" : "owe"} rent`} />
            </div>
          )}
          {confirm.length > 0 && (
            <div className={card}>
              <Group title="To confirm" rows={confirm} first={2} more={(left) => `${left} more to confirm`} />
            </div>
          )}
          {soon.length > 0 && (
            <div className={card}>
              <Group title="Moving in soon" rows={soon} first={2} more={(left) => `${left} more moving in`} />
            </div>
          )}
          {paid.length > 0 && (
            <div className="rounded-[22px] bg-card p-2">
              <Fold words={paidWords(paid)}>
                <div className="px-2">
                  <Rows rows={paid} />
                </div>
              </Fold>
            </div>
          )}
        </div>

        <div className={`${card} hidden min-w-0 self-start lg:flex`} aria-live="polite">
          {show !== "paid" && o.length > 0 && <Group title="Owes rent" rows={o} first={o.length} more={String} />}
          {show !== "paid" && c.length > 0 && <Group title="To confirm" rows={c} first={c.length} more={String} />}
          {show === "need" && !o.length && !c.length && <p className="text-[17px] leading-[23px] text-soft">Nobody needs you here.</p>}
          {show === "all" && s.length > 0 && <Group title="Moving in soon" rows={s} first={s.length} more={String} />}
          {show !== "need" && (p.length ? <Group title="Paid" rows={p} first={p.length} more={String} /> : show === "paid" && nothing)}
          {show === "need" && p.length > 0 && (
            <Fold words={paidWords(p)} className="-mx-2">
              <Rows rows={p} />
            </Fold>
          )}
        </div>
        <div className="hidden lg:block">
          <Boxes homes={homeId ? homes.filter(({ id }) => id === homeId) : homes} />
        </div>
      </div>
    </>
  );
}
