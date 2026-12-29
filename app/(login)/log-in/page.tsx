import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { PageTitle } from "@/components/page-title";
import { getPersonOrVisitor } from "@/lib/person";
import { LogInForm } from "./log-in-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LogInPage() {
  const person = await getPersonOrVisitor();
  if (person) redirect(`/${person.role}`);

  return (
    <div className="flex flex-col gap-4">
      <BackLink href="/" />
      <PageTitle title="Welcome back">Log in to see your homes or your rent</PageTitle>
      <LogInForm />
      <p className="px-1 text-base leading-[22px] text-soft">
        New tenants join through a home they applied for or an invite link from the owner.
      </p>
    </div>
  );
}
