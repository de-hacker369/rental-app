import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";
import { getWords } from "@/lib/get-words";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.wrong.notFound };
}

/** In the app on the home screen there is no address bar and no back button, so this page has its own way on. */
export default async function NotFound() {
  const { wrong: say } = (await getWords()).t;
  return (
    <main className="mx-auto flex max-w-[480px] flex-col gap-4 px-4 pt-8">
      <PageTitle top title={say.notHere}>{say.oldLink}</PageTitle>
      <Card>
        {/* The first page sends someone who is logged in on to their own pages. */}
        <ButtonLink href="/">{say.start}</ButtonLink>
      </Card>
    </main>
  );
}
