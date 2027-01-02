import type { Metadata } from "next";
import { getWords } from "@/lib/get-words";
import { getListings } from "@/lib/public-homes";
import { HomesList } from "./homes-list";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.list.page };
}

export default async function Homes({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  await searchParams; // the list depends on the address, so the server never keeps an old one
  return <HomesList homes={await getListings()} />;
}
