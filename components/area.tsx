"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, use, useState, type ReactNode } from "react";
import { appName } from "@/lib/app-name";
import type { MenuFacts } from "@/lib/menu-facts";
import type { Words } from "@/lib/speak";
import { useBallLanded } from "./ball-waits";
import { LanguageButton, useWords } from "./language";
import { BallLandsHere } from "./log-in-button";
import { Logo } from "./logo";
import { LateNumber, Menu, WaitingNumber, type MenuItem } from "./menu";
import { NewestFacts, NewestHome } from "./menu-news";
import { AccountLink, MenuLogo, OwnerCard, RentedCard } from "./owner-menu";
import { ThemeButton } from "./theme-switch";
import { TopBar } from "./top-bar";

type Looker = "owner" | "tenant" | null;
/** Someone who is logged in gets a way back to their own pages. On a computer, a guest has "Log in" and the theme button instead of Account. */
function visitorItems(who: Looker, { menu }: Words["t"]): MenuItem[] {
  const homes: MenuItem = { label: menu.homes, icon: "home", href: "/homes" };
  if (who === "owner") return [homes, { label: menu.myHomes, icon: "key", href: "/owner" }, { label: menu.account, icon: "user", href: "/owner/account" }];
  if (who === "tenant") return [homes, { label: menu.myRent, icon: "rent", href: "/tenant" }, { label: menu.account, icon: "user", href: "/tenant/account" }];
  return [homes, { label: menu.myRent, icon: "rent", href: "/log-in", only: "bottom" }, { label: menu.account, icon: "user", href: "/account", only: "bottom" }];
}

const page = "mx-auto flex max-w-[560px] flex-col gap-4 px-4 pt-8 pb-28 sm:max-w-[820px] sm:px-6 lg:pb-12 print:has-[.print-page]:max-w-none print:has-[.print-page]:p-0";

const bottomLink = "press flex min-h-11 min-w-11 items-center justify-center pt-1 font-medium underline-offset-4 hover:underline";

/** The menu and the space around a page. It hides nothing: each page checks the person itself. */
export function VisitorArea({ who, children }: { who: Looker; children: ReactNode }) {
  const { t } = useWords();
  const path = usePathname();
  useBallLanded();
  const isWelcome = path === "/";
  return (
    <div data-has-theme className={isWelcome ? "" : "lg:pt-[82px]"}>
      {/* The first page has its own buttons on a phone, so the photo stays free. */}
      <div className={isWelcome ? "hidden lg:block" : "[&>nav]:lg:border-line [&>nav]:lg:bg-card/92"}>
        <Menu
          look="top"
          items={visitorItems(who, t)}
          active={isWelcome ? "" : path.startsWith("/account") ? t.menu.account : t.menu.homes}
          top={
            <Link href="/" className="press flex h-14 items-center gap-2.5 rounded-[13px] px-2 font-title text-[20px] leading-6 font-bold">
              <Logo part="mark" width={44} alt="" />
              {appName}
            </Link>
          }
          end={
            <>
              {!who && (
                <Link href="/log-in" className="press flex h-12 items-center rounded-[15px] bg-teal px-6 pt-1 text-[17px] font-semibold text-white">
                  {t.menu.logIn}
                </Link>
              )}
              <LanguageButton />
              <ThemeButton />
            </>
          }
        />
      </div>
      <main className={isWelcome ? "" : `${page} lg:max-w-[1232px] lg:px-4 lg:pt-6`}>{children}</main>
      {/* On a computer a guest has no Account in the menu, so Help and the two texts are here. */}
      <nav aria-label={t.bottom.label} className={`mx-auto hidden max-w-[1232px] gap-6 px-5 pb-8 text-[17px] text-soft lg:flex print:hidden ${isWelcome ? "pt-4" : ""}`}>
        <Link href={who ? `/${who}/account/help` : "/account/help"} className={bottomLink}>
          {t.account.help}
        </Link>
        <Link href="/privacy" target="_blank" rel="noopener" className={bottomLink}>
          {t.account.privacy}
        </Link>
        <Link href="/terms" target="_blank" rel="noopener" className={bottomLink}>
          {t.account.terms}
        </Link>
      </nav>
    </div>
  );
}

const tenantItems = ({ menu }: Words["t"]): MenuItem[] => [
  { label: menu.myRent, icon: "rent", href: "/tenant", group: menu.yourHome },
  { label: menu.myHome, icon: "key", href: "/tenant/my-home", only: "side" },
  { label: menu.contract, icon: "doc", href: "/tenant/contract" },
  { label: menu.homes, icon: "home", href: "/homes", group: menu.lookAround },
  { label: menu.account, icon: "user", href: "/tenant/account", only: "bottom" },
];

type Owner = { name: string; phone: string | null } | null;
const ReadOwner = ({ owner }: { owner: Promise<Owner> }) => {
  const found = use(owner);
  return found && <OwnerCard owner={found} />;
};

/** Someone who only applied has no home yet, so "My home" and "Contract" are not in the menu. */
export function TenantArea({ name, owner, hasHome, children }: { name: string; owner: Promise<Owner>; hasHome: boolean; children: ReactNode }) {
  const { t } = useWords();
  const path = usePathname();
  useBallLanded();
  // The owner can say yes while this menu is open. The page that shows the new home then tells it.
  const [newest, setNewest] = useState<boolean | null>(null);
  const all = tenantItems(t);
  const items = (newest ?? hasHome) ? all : all.filter(({ href }) => href !== "/tenant/my-home" && href !== "/tenant/contract");
  // Payments and receipts belong to My rent. On a phone, My home opens from there too.
  const active = path.startsWith("/tenant/contract") ? t.menu.contract : path.startsWith("/tenant/account") ? t.menu.account : (all.find((item) => item.href === path)?.label ?? t.menu.myRent);
  return (
    <NewestHome value={setNewest}>
      <div className="lg:pl-[228px] xl:pl-[264px] print:pl-0">
        <BallLandsHere />
        <Menu
          look="side"
          items={items}
          active={active}
          activeAtBottom={active === t.menu.myHome ? t.menu.myRent : active}
          top={<MenuLogo />}
          end={
            <>
              <Suspense fallback={null}>
                <ReadOwner owner={owner} />
              </Suspense>
              <AccountLink name={name} on={active === t.menu.account} href="/tenant/account" words={t.menu.tenantAccount} />
            </>
          }
        />
        <main className={`${page} lg:max-w-[1180px] lg:pt-4`}>{children}</main>
      </div>
    </NewestHome>
  );
}

/** Which button lights up, by its name in the menu words. Tenants and payments belong to Rent. On a phone, Money and Requests open from Homes. */
function ownerSection(path: string, { menu, ownerMenu }: Words["t"]) {
  const [, , part] = path.split("/");
  if (part === "rent" || part === "tenants" || part === "payments") return ownerMenu.rent;
  if (part === "money") return ownerMenu.money;
  if (part === "requests") return ownerMenu.requests;
  if (part === "contracts") return ownerMenu.contracts;
  return part === "account" ? menu.account : menu.homes;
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
  const { t } = useWords();
  const say = t.ownerMenu;
  const active = ownerSection(usePathname(), t);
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
    { label: t.menu.homes, icon: "home", href: "/owner", group: say.everyDay },
    { label: say.rent, icon: "rent", href: "/owner/rent", badge: show((facts) => facts && <LateNumber count={facts.owing} />) },
    { label: say.requests, icon: "calendar", href: "/owner/requests", only: "side", badge: show((facts) => facts && <WaitingNumber count={facts.asks} />) },
    { label: say.money, icon: "money", href: "/owner/money", group: say.records, only: "side" },
    { label: say.contracts, icon: "doc", href: "/owner/contracts" },
    { label: t.menu.account, icon: "user", href: "/owner/account", only: "bottom" },
  ];

  return (
    <NewestFacts value={told.tell}>
      <div data-has-theme className="lg:pl-[228px] xl:pl-[264px] print:pl-0">
        <BallLandsHere />
        <Menu
          look="side"
          items={items}
          active={active}
          activeAtBottom={active === say.money || active === say.requests ? t.menu.homes : active}
          top={<MenuLogo />}
          end={
            <>
              {show((facts) => facts && <RentedCard {...facts} />)}
              <AccountLink name={name} on={active === t.menu.account} href="/owner/account" words={say.ownerAccount} />
            </>
          }
        />
        <header className="mx-auto hidden max-w-[1180px] px-6 pt-5 lg:block print:hidden">
          {show((facts) => (
            <TopBar facts={facts} />
          ))}
        </header>
        <main className={`${page} lg:max-w-[1180px] lg:pt-4`}>{children}</main>
      </div>
    </NewestFacts>
  );
}
