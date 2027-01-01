import type { ReactNode } from "react";
import { PageTheme } from "./top-row";

/** So one word never stands alone on the last line. */
export const keepLastTwoTogether = (title: string) => (title.split(" ").length > 2 ? title.replace(/ (\S+)$/, "\u00a0$1") : title);

/** "top" is for a page without a Back button: then light or dark stands next to the title. */
export function PageTitle({ title, top = false, children }: { title: string; top?: boolean; children?: ReactNode }) {
  const words = (
    <>
      <h1 tabIndex={-1} className="font-title text-[25px] leading-[32px] font-bold outline-none">
        {keepLastTwoTogether(title)}
      </h1>
      {children && <p className="pt-1 text-balance text-[17px] leading-[23px] text-soft">{children}</p>}
    </>
  );
  if (!top) return <header className="px-1">{words}</header>;
  return (
    <header className="flex items-start justify-between gap-3 pl-1">
      <div className="min-w-0">{words}</div>
      <PageTheme />
    </header>
  );
}
