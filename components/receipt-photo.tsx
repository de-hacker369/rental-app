"use client";

import { useState } from "react";
import { Card } from "./cards";
import { useWords } from "./language";
import { PageTitle } from "./page-title";
import { TopRow } from "./top-row";

/** The photo behind it works for 1 minute, only for this tenant and this owner. Opening the page again makes a new link. */
export function ReceiptPhoto({ id, back, about }: { id: string; back: string; about: string }) {
  const { receiptPhoto: say } = useWords().t;
  const [failed, setFailed] = useState(false);
  return (
    <>
      <TopRow href={back} />
      <PageTitle title={say.page}>{about}</PageTitle>
      <Card className="max-w-[640px] pb-5">
        {failed ? (
          <p role="alert" className="text-[17px] leading-[23px]">
            {say.didNotOpen}
          </p>
        ) : (
          <img src={`/receipts/${id}`} alt={say.alt} onError={() => setFailed(true)} className="mx-auto min-h-40 max-w-full rounded-[12px]" />
        )}
      </Card>
    </>
  );
}
