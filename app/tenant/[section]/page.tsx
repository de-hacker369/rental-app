import { notFound, redirect } from "next/navigation";
import { only } from "@/lib/person";

/** Only for an old link: the homes are at /homes now. */
export default async function TenantSection({ params }: { params: Promise<{ section: string }> }) {
  await only("tenant");
  if ((await params).section === "homes") redirect("/homes");
  notFound();
}
