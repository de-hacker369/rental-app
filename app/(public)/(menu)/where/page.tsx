import type { Metadata } from "next";
import { getListings } from "@/lib/public-homes";
import { ChooseArea } from "./choose-area";

export const metadata: Metadata = { title: "Where do you want to live?" };

export default async function Where() {
  return <ChooseArea homes={await getListings()} />;
}
