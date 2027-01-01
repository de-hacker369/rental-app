import type { Metadata } from "next";
import { getWords } from "@/lib/get-words";
import { getListings } from "@/lib/public-homes";
import { ChooseArea } from "./choose-area";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.where.title };
}

export default async function Where() {
  return <ChooseArea homes={await getListings()} />;
}
