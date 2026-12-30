import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ThemeCard } from "@/components/account";
import { VisitorArea } from "@/components/area";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { getPersonOrVisitor } from "@/lib/person";

export const metadata: Metadata = { title: "Account" };

export default async function VisitorAccount() {
  const person = await getPersonOrVisitor();
  if (person) redirect(`/${person.role}/account`);

  return (
    <VisitorArea>
      <PageTitle title="Account">You are not logged in</PageTitle>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <p className="text-[17px] leading-[23px]">Owners and tenants log in here. You can look at homes without an account.</p>
          <ButtonLink href="/log-in">Log in</ButtonLink>
        </Card>
        <ThemeCard />
      </div>
    </VisitorArea>
  );
}
