import type { Metadata } from "next";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { AddProperty } from "./add-property";

export const metadata: Metadata = { title: "Add a property" };

export default async function NewProperty() {
  const person = await only("owner");
  return <AddProperty personId={person.id} today={await today()} />;
}
