"use client";

import { createContext, useContext, useEffect } from "react";
import type { MenuFacts } from "@/lib/menu-facts";

export const NewestFacts = createContext<(facts: MenuFacts) => void>(() => {});

/** A page that just read the homes gives the newest numbers to the menu, so the menu and the page never disagree. */
export function MenuNews({ facts }: { facts: MenuFacts }) {
  const tell = useContext(NewestFacts);
  useEffect(() => tell(facts), [tell, facts]);
  return null;
}

export const NewestHome = createContext<(has: boolean) => void>(() => {});

/** "My rent" knows if the tenant has a home now, and tells the menu. */
export function HomeNews({ has }: { has: boolean }) {
  const tell = useContext(NewestHome);
  useEffect(() => tell(has), [tell, has]);
  return null;
}
