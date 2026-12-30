"use client";

import { usePathname } from "next/navigation";
import { Suspense, use, useState, type ReactNode } from "react";
import type { MenuFacts } from "@/lib/menu-facts";
import { useBallLanded } from "./ball-waits";
import { BallLandsHere } from "./log-in-button";
import { LateNumber, Menu, type MenuItem } from "./menu";
import { NewestFacts } from "./menu-news";
import { AccountLink, MenuLogo, OwnerCard, RentedCard } from "./owner-menu";
import { TopBar } from "./top-bar";

const visitorItems: MenuItem[] = [
  { label: "Homes", icon: "home", href: "/" }, // the short front page, until step 7
  { label: "My rent", icon: "rent", href: "/log-in" },
  { label: "Account", icon: "user", href: "/account" },
];

const page = "mx-auto flex max-w-[560px] flex-col gap-4 px-4 pt-8 pb-28 sm:max-w-[820px] sm:px-6 lg:pb-12";

/** The menu and the space around a page. It hides nothing: each page checks the person itself. */
export function VisitorArea({ children }: { children: ReactNode }) {
  const path = usePathname();
  useBallLanded();
  const active = visitorItems.find((item) => item.href === path)?.label ?? visitorItems[0].label;
  return (
    <div className="lg:pt-[82px]">
      <Menu look="top" items={visitorItems} active={active} />
      <main className={`${page} lg:max-w-[1072px] lg:px-4 lg:pt-10`}>{children}</main>
    </div>
  );
}

const tenantItems: MenuItem[] = [
  { label: "My rent", icon: "rent", href: "/tenant", group: "Your home" },
  { label: "My home", icon: "key", href: "/tenant/my-home", only: "side" },
  { label: "Contract", icon: "doc", href: "/tenant/contract" },
  { label: "Homes", icon: "home", href: "/tenant/homes", group: "Look around" },
  { label: "Account", icon: "user", href: "/tenant/account", only: "bottom" },
];

type Owner = { name: string; phone: string | null } | null;
const ReadOwner = ({ owner }: { owner: Promise<Owner> }) => {
  const found = use(owner);
  return found && <OwnerCard owner={found} />;
};

export function TenantArea({ name, owner, children }: { name: string; owner: Promise<Owner>; children: ReactNode }) {
  const path = usePathname();
  useBallLanded();
  // Payments and receipts belong to My rent. On a phone, My home opens from there too.
  const active = tenantItems.find((item) => item.href === path)?.label ?? "My rent";
  return (
    <div className="lg:pl-[228px] xl:pl-[264px]">
      <BallLandsHere />
      <Menu
        look="side"
        items={tenantItems}
        active={active}
        activeAtBottom={active === "My home" ? "My rent" : active}
        top={<MenuLogo />}
        end={
          <>
            <Suspense fallback={null}>
              <ReadOwner owner={owner} />
            </Suspense>
            <AccountLink name={name} on={active === "Account"} href="/tenant/account" words="Tenant account" />
          </>
        }
      />
      <main className={`${page} lg:max-w-[1180px] lg:pt-4`}>{children}</main>
    </div>
  );
}

/** Which button lights up. Tenants and payments belong to Rent. On a phone, Money opens from Homes. */
function ownerSection(path: string) {
  const [, , part] = path.split("/");
  if (part === "rent" || part === "tenants" || part === "payments") return "Rent";
  if (part === "money") return "Money";
  if (part === "contracts") return "Contracts";
  return part === "account" ? "Account" : "Homes";
}

type FactsProps = { facts: Promise<MenuFacts | null>; newest: MenuFacts | null; children: (facts: MenuFacts | null) => ReactNode };
const Read = ({ facts, newest, children }: FactsProps) => children(newest ?? use(facts));
/** The menu shows at once. Its numbers follow when the database has answered. */
const WithFacts = ({ children, ...both }: FactsProps) => (
  <Suspense fallback={children(null)}>
    <Read {...both}>{children}</Read>
  </Suspense>
);

export function OwnerArea({ name, facts, children }: { name: string; facts: Promise<MenuFacts | null>; children: ReactNode }) {
  const active = ownerSection(usePathname());
  useBallLanded();
  // The page gives newer numbers than the menu had. After a change on the server, the menu gets new ones itself.
  const [newest, setNewest] = useState<{ after: typeof facts; facts: MenuFacts } | null>(null);
  const [tell] = useState(() => (after: typeof facts) => (page: MenuFacts) => setNewest({ after, facts: page }));
  const [told, setTold] = useState(() => ({ after: facts, tell: tell(facts) }));
  if (told.after !== facts) setTold({ after: facts, tell: tell(facts) });
  const show = (draw: FactsProps["children"]) => (
    <WithFacts facts={facts} newest={newest?.after === facts ? newest.facts : null}>
      {draw}
    </WithFacts>
  );

  const items: MenuItem[] = [
    { label: "Homes", icon: "home", href: "/owner", group: "Every day" },
    { label: "Rent", icon: "rent", href: "/owner/rent", badge: show((facts) => facts && <LateNumber count={facts.owing} />) },
    { label: "Money", icon: "money", href: "/owner/money", group: "Records", only: "side" },
    { label: "Contracts", icon: "doc", href: "/owner/contracts" },
    { label: "Account", icon: "user", href: "/owner/account", only: "bottom" },
  ];

  return (
    <NewestFacts value={told.tell}>
      <div className="lg:pl-[228px] xl:pl-[264px]">
        <BallLandsHere />
        <Menu
          look="side"
          items={items}
          active={active}
          activeAtBottom={active === "Money" ? "Homes" : active}
          top={<MenuLogo />}
          end={
            <>
              {show((facts) => facts && <RentedCard {...facts} />)}
              <AccountLink name={name} on={active === "Account"} href="/owner/account" words="Owner account" />
            </>
          }
        />
        <header className="mx-auto hidden max-w-[1180px] px-6 pt-5 lg:block">
          {show((facts) => (
            <TopBar facts={facts} />
          ))}
        </header>
        <main className={`${page} lg:max-w-[1180px] lg:pt-4`}>{children}</main>
      </div>
    </NewestFacts>
  );
}
