import type { ReactNode } from "react";

/** So one word never stands alone on the last line. */
export const keepLastTwoTogether = (title: string) => (title.split(" ").length > 2 ? title.replace(/ (\S+)$/, "\u00a0$1") : title);

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="px-1">
      <h1 tabIndex={-1} className="font-title text-[25px] leading-[32px] font-bold outline-none">
        {keepLastTwoTogether(title)}
      </h1>
      {children && <p className="pt-1 text-balance text-[17px] leading-[23px] text-soft">{children}</p>}
    </header>
  );
}
