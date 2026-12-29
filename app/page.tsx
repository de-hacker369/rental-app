import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button, ButtonLink, IconButton } from "@/components/button";
import { Card, GlassCard, HouseCard, Paper } from "@/components/cards";
import { Menu, type MenuItem } from "@/components/menu";
import { MonthLegend, MonthStrip, type MonthStatus } from "@/components/month-strip";
import { ThemeSwitch } from "@/components/theme-switch";
import { TextField } from "@/components/text-field";
import { DemoForm } from "./demo-form";

// The step 1 test page. The real welcome page replaces it in step 7.

const views = {
  owner: {
    label: "Owner",
    look: "side",
    tabs: [["Homes", "home"], ["Rent", "rent"], ["Contracts", "doc"], ["Account", "user"]],
  },
  tenant: {
    label: "Tenant",
    look: "side",
    tabs: [["My rent", "rent"], ["Contract", "doc"], ["Homes", "home"], ["Account", "user"]],
  },
  visitor: {
    label: "Visitor",
    look: "top",
    tabs: [["Homes", "home"], ["My rent", "rent"], ["Account", "user"]],
  },
} as const;

const monthNames = ["Dec", "Jan", "Feb", "Mar", "Apr", "May"];

function months(...known: MonthStatus[]) {
  return monthNames.map((name, index) => ({ name, status: known[index] ?? "later" }));
}

const rooms = [
  { tenant: "Neema", room: "Room 1", words: "Paid to 31 January", colour: "text-accent", months: months("paid", "paid") },
  { tenant: "Baraka", room: "Room 2", words: "Owes 150,000 for December", colour: "text-late", months: months("owed") },
  { tenant: "Rehema", room: "Room 3", words: "450,000 to confirm", colour: "text-ink", months: months("paid", "confirm", "confirm", "confirm") },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h2 className="px-1 text-[19px] leading-[26px] font-semibold">{title}</h2>
      {children}
    </section>
  );
}

type PageProps = { searchParams: Promise<{ view?: string | string[]; tab?: string | string[] }> };

export default async function TestPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const viewName = query.view === "tenant" || query.view === "visitor" ? query.view : "owner";
  const view = views[viewName];
  const items: MenuItem[] = view.tabs.map(([label, icon]) => ({
    label,
    icon,
    href: `/?view=${viewName}&tab=${encodeURIComponent(label)}`,
  }));
  const active = items.find((item) => item.label === query.tab)?.label ?? items[0].label;
  const side = view.look === "side";

  return (
    <div className={side ? "lg:pl-[228px]" : "lg:pt-[82px]"}>
      <Menu look={view.look} items={items} active={active} keepPlace />

      <main className="mx-auto flex max-w-[560px] flex-col gap-7 px-4 pt-4 pb-28 sm:max-w-[820px] sm:px-6 lg:max-w-[1072px] lg:px-4 lg:pb-12">
        <header className="relative flex h-[236px] flex-col justify-between overflow-hidden rounded-[26px] p-4 lg:h-[300px]">
          <Image src="/photos/sinza-rooms.jpg" alt="" fill priority sizes="(min-width: 900px) 1040px, 100vw" className="object-cover" />
          <div className="relative flex justify-between">
            <IconButton icon="back" label="Back" />
            <IconButton icon="plus" label="Add a room" />
          </div>
          <GlassCard className="relative flex flex-col gap-1.5 rounded-[22px] px-5 pt-[18px] pb-3.5 sm:max-w-[440px]">
            <h1 className="font-title text-[21px] leading-[25px] font-bold">Every piece in one place</h1>
            <p className="text-base leading-[22px]">Test page. Fake data, nothing is saved.</p>
          </GlassCard>
        </header>

        <Section title="Try the real screens">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <ButtonLink href="/log-in">Log in</ButtonLink>
            <ButtonLink href="/account" look="second">Account, for a visitor</ButtonLink>
          </div>
        </Section>

        <Section title="Menu">
          <div className="flex gap-1.5">
            {Object.entries(views).map(([name, { label }]) => {
              const on = name === viewName;
              return (
                <Link
                  key={name}
                  href={`/?view=${name}`}
                  scroll={false}
                  aria-current={on ? "true" : undefined}
                  className={`press flex h-11 items-center rounded-[13px] px-3.5 pt-1 text-base ${on ? "bg-teal font-semibold text-white" : "border border-edge bg-card font-medium"}`}
                >
                  {label}
                </Link>
              );
            })}
          </div>
          <p className="px-1 text-[15px] leading-5 text-soft">
            Choose who is looking. The menu is at the bottom on a phone. On a computer it is at the{" "}
            {side ? "side" : "top"}.
          </p>
        </Section>

        <Section title="Light or dark">
          <ThemeSwitch />
          <p className="px-1 text-[15px] leading-5 text-soft">This phone or computer remembers your choice.</p>
        </Section>

        <div className="grid gap-7 sm:grid-cols-2 lg:gap-6">
          <Section title="Send a payment">
            <Card>
              <DemoForm />
            </Card>
          </Section>

          <Section title="Buttons and form field">
            <Card className="flex flex-col gap-4">
              <Button>Main button</Button>
              <Button look="second">Second button</Button>
              <TextField label="Date paid" defaultValue="29 December 2026" hint="The day you sent the money" />
            </Card>
          </Section>
        </div>

        <Section title="Month strip">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:gap-4 xl:grid-cols-3">
            {rooms.map((room) => (
              <Card key={room.tenant} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-x-3">
                  <div>
                    <h3 className="text-[19px] leading-[26px] font-semibold">{room.tenant}</h3>
                    <p className="text-[15px] leading-5 text-soft">{room.room}</p>
                  </div>
                  <p className={`text-[15px] leading-[22px] font-semibold ${room.colour}`}>{room.words}</p>
                </div>
                <MonthStrip months={room.months} />
              </Card>
            ))}
          </div>
          <div className="px-1">
            <MonthLegend />
          </div>
        </Section>

        <Section title="Glass cards">
          <div className="grid gap-3.5 sm:grid-cols-2 lg:gap-6">
            <HouseCard name="Tegeta house" facts="3 bedrooms, 2 bathrooms, parking" price="TZS 500,000 a month" freeFrom="Free 1 Jan" photo="/photos/tegeta-house.jpg" photoPosition="50% 64%" />
            <HouseCard name="Mikocheni apartment" facts="2 bedrooms" price="TZS 700,000 a month" photo="/photos/mikocheni-apartment.jpg" />
          </div>
        </Section>

        <Section title="Contract paper">
          <Paper className="flex flex-col gap-1.5">
            <h3 className="text-[19px] leading-[26px] font-semibold">Sample contract</h3>
            <p className="text-base leading-[22px]">Rehema (sample), Room 3, Sinza Rooms. TZS 150,000 a month.</p>
            <p className="text-[15px] leading-5 text-soft">
              Contracts, printed pages and PDFs stay white in both themes.
            </p>
          </Paper>
        </Section>
      </main>
    </div>
  );
}
