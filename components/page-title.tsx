import type { ReactNode } from "react";

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="px-1">
      <h1 tabIndex={-1} className="font-title text-[25px] leading-[32px] font-bold outline-none">
        {title}
      </h1>
      {children && <p className="pt-1 text-[17px] leading-[23px] text-soft">{children}</p>}
    </header>
  );
}
