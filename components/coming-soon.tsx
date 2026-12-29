import type { ReactNode } from "react";
import { Card } from "./cards";
import { PageTitle } from "./page-title";

/** Holds the place of a page until its step in PLAN.md. */
export function ComingSoon({ title, about, children }: { title: string; about?: string; children: ReactNode }) {
  return (
    <>
      <PageTitle title={title}>{about}</PageTitle>
      <Card>
        <p className="text-[17px] leading-[23px]">{children}</p>
      </Card>
    </>
  );
}
