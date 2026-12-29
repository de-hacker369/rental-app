"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Role } from "@/lib/person";
import { useBallLanded } from "./ball-waits";
import { BallLandsHere } from "./log-in-button";
import { Menu, type MenuItem } from "./menu";

const menus: Record<Role | "visitor", { look: "side" | "top"; items: MenuItem[] }> = {
  owner: {
    look: "side",
    items: [
      { label: "Homes", icon: "home", href: "/owner" },
      { label: "Rent", icon: "rent", href: "/owner/rent" },
      { label: "Contracts", icon: "doc", href: "/owner/contracts" },
      { label: "Account", icon: "user", href: "/owner/account" },
    ],
  },
  tenant: {
    look: "side",
    items: [
      { label: "My rent", icon: "rent", href: "/tenant" },
      { label: "Contract", icon: "doc", href: "/tenant/contract" },
      { label: "Homes", icon: "home", href: "/tenant/homes" },
      { label: "Account", icon: "user", href: "/tenant/account" },
    ],
  },
  visitor: {
    look: "top",
    items: [
      { label: "Homes", icon: "home", href: "/?view=visitor" }, // the test page, until step 7
      { label: "My rent", icon: "rent", href: "/log-in" },
      { label: "Account", icon: "user", href: "/account" },
    ],
  },
};

/** The menu and the space around a page. It hides nothing: each page checks the person itself. */
export function Area({ who, children }: { who: Role | "visitor"; children: ReactNode }) {
  const path = usePathname();
  useBallLanded();
  const { look, items } = menus[who];
  const active = items.find((item) => item.href === path)?.label ?? items[0].label;

  return (
    <div className={look === "side" ? "lg:pl-[228px]" : "lg:pt-[82px]"}>
      {who !== "visitor" && <BallLandsHere />}
      <Menu look={look} items={items} active={active} />
      <main className="mx-auto flex max-w-[560px] flex-col gap-4 px-4 pt-8 pb-28 sm:max-w-[820px] sm:px-6 lg:max-w-[1072px] lg:px-4 lg:pt-10 lg:pb-12">{children}</main>
    </div>
  );
}
