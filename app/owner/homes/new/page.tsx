import { getWords } from "@/lib/get-words";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { AddProperty } from "./add-property";

export const generateMetadata = async () => ({ title: (await getWords()).t.propertyForm.page });

export default async function NewProperty() {
  const person = await only("owner");
  return <AddProperty personId={person.id} today={await today()} />;
}
