"use client";

import { Button } from "@/components/button";
import { Card } from "@/components/cards";
import { PageTitle } from "@/components/page-title";

export default function ErrorPage() {
  return (
    <main className="mx-auto flex max-w-[480px] flex-col gap-4 px-4 pt-8">
      <PageTitle title="Something went wrong">This is our fault, not yours</PageTitle>
      <Card className="flex flex-col gap-4">
        <p className="text-[17px] leading-[23px]">Check your internet, then try again. If it stays broken, wait a few minutes.</p>
        <Button onClick={() => location.reload()}>Try again</Button>
        <Button look="second" onClick={() => location.assign("/log-in")}>
          Go to the start
        </Button>
      </Card>
    </main>
  );
}
