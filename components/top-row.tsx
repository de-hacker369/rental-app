import type { ReactNode } from "react";
import { BackLink } from "./button";
import { LanguageButton } from "./language";
import { ThemeButton } from "./theme-switch";

/**
 * The buttons at the top of a page: the other language (only for guests) and light or dark. On a computer the owner's bar and the guests' menu
 * have them already (their area says data-has-theme), so there they hide.
 */
export const PageTheme = ({ look }: { look?: "page" | "photo" }) => (
  <div className="flex shrink-0 gap-3 lg:in-data-[has-theme]:hidden print:hidden">
    <LanguageButton look={look} />
    <ThemeButton look={look} />
  </div>
);

/** The first row of a page: Back on the left, light or dark on the right. Other buttons go between them. */
export function TopRow({ href, label, children }: { href: string; label?: string; children?: ReactNode }) {
  return (
    <TopLine back={<BackLink href={href} label={label} />}>{children}</TopLine>
  );
}

export function TopLine({ back, children }: { back: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 print:hidden">
      {back}
      <div className="flex min-w-0 items-center gap-3">
        {children}
        <PageTheme />
      </div>
    </div>
  );
}
