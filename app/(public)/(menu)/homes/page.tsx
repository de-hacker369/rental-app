import type { Metadata } from "next";
import { getListings } from "@/lib/public-homes";
import { HomesList } from "./homes-list";

export const metadata: Metadata = { title: "Homes to rent" };

export default async function Homes({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  await searchParams; // the list depends on the address, so the server never keeps an old one
  return <HomesList homes={await getListings()} />;
}
