"use client";

import { useState } from "react";
import { BackLink } from "./button";
import { Card } from "./cards";
import { PageTitle } from "./page-title";

/** The photo behind it works for 1 minute, only for this tenant and this owner. Opening the page again makes a new link. */
export function ReceiptPhoto({ id, back, about }: { id: string; back: string; about: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <BackLink href={back} />
      <PageTitle title="Receipt photo">{about}</PageTitle>
      <Card className="max-w-[640px] pb-5">
        {failed ? (
          <p role="alert" className="text-[17px] leading-[23px]">
            The photo did not open. Check your internet, go back and open it again.
          </p>
        ) : (
          <img src={`/receipts/${id}`} alt="The receipt photo that the tenant sent" onError={() => setFailed(true)} className="mx-auto min-h-40 max-w-full rounded-[12px]" />
        )}
      </Card>
    </>
  );
}
