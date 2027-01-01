"use client";

import { Button } from "@/components/button";
import { Card } from "@/components/cards";
import { useWords } from "@/components/language";
import { PageTitle } from "@/components/page-title";

export default function ErrorPage() {
  const { wrong: say } = useWords().t;
  return (
    <main className="mx-auto flex max-w-[480px] flex-col gap-4 px-4 pt-8">
      <PageTitle top title={say.title}>{say.about}</PageTitle>
      <Card className="flex flex-col gap-4">
        <p className="text-[17px] leading-[23px]">{say.words}</p>
        <Button onClick={() => location.reload()}>{say.again}</Button>
        <Button look="second" onClick={() => location.assign("/")}>
          {say.start}
        </Button>
      </Card>
    </main>
  );
}
