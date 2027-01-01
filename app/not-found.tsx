import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";

export const metadata: Metadata = { title: "Not found" };

/** In the app on the home screen there is no address bar and no back button, so this page has its own way on. */
export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-[480px] flex-col gap-4 px-4 pt-8">
      <PageTitle top title="This page is not here">The link may be old, or the page belongs to someone else</PageTitle>
      <Card>
        {/* The first page sends someone who is logged in on to their own pages. */}
        <ButtonLink href="/">Go to the start</ButtonLink>
      </Card>
    </main>
  );
}
