"use client";

import { useWords } from "./language";
import { Card } from "./cards";
import { PageTitle } from "./page-title";
import { TopRow } from "./top-row";

/** Short answers for one kind of person. The questions follow what that person can do. */
export function HelpPage({ who }: { who: "guest" | "tenant" | "owner" }) {
  const { t } = useWords();
  const { title, about, [who]: questions } = t.help;
  return (
    <>
      <TopRow href={who === "guest" ? "/account" : `/${who}/account`} label={t.account.back} />
      <PageTitle title={title}>{about}</PageTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        {questions.map(({ question, answer }) => (
          <Card key={question} className="pb-5">
            <h2 className="text-balance text-[19px] leading-[26px] font-semibold">{question}</h2>
            <p className="pt-1.5 text-pretty text-[17px] leading-[23px] text-soft">{answer}</p>
          </Card>
        ))}
      </div>
    </>
  );
}
