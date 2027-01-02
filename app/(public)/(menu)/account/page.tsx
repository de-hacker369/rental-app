import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountLists } from "@/components/account";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { getWords } from "@/lib/get-words";
import { getPersonOrVisitor } from "@/lib/person";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.account.guest };
}

export default async function VisitorAccount() {
  const [person, { t }] = await Promise.all([getPersonOrVisitor(), getWords()]);
  const words = t.account;
  if (person) redirect(`/${person.role}/account`);

  return (
    <>
      <PageTitle top title={words.guest}>
        {words.notLoggedIn}
      </PageTitle>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Card className="flex flex-col gap-4 pb-5">
          <p className="text-[17px] leading-[23px]">{words.noAccount}</p>
          <ButtonLink href="/log-in">{words.logIn}</ButtonLink>
        </Card>
        <div className="flex flex-col gap-5 sm:gap-4">
          <AccountLists help="/account/help" />
        </div>
      </div>
    </>
  );
}
