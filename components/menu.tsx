"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useWords } from "./language";
import { Icon, type IconName } from "./icons";

export type MenuItem = {
  label: string;
  icon: IconName;
  href: string;
  /** A small title above this item, only in the side menu. */
  group?: string;
  /** Only at the bottom (phone and tablet), or only at the side (computer). */
  only?: "bottom" | "side";
  /** A pink number, with the words a screen reader says. */
  badge?: ReactNode;
};

// On a phone both menus float at the bottom. On a tablet they are wider, with the words next to the icons. On a computer the dark one becomes
// a side menu and the light one a top menu. A soft shape lies behind the open page.
const looks = {
  side: {
    nav: "on-dark border border-bar-edge bg-bar lg:inset-y-4 lg:right-auto lg:left-4 lg:mx-0 lg:h-auto lg:flex-col lg:items-stretch lg:justify-start lg:gap-1.5 lg:overflow-y-auto lg:px-3 lg:py-5",
    link: "lg:w-full lg:flex-none lg:justify-start lg:gap-3 lg:rounded-[13px] lg:px-4",
    on: "bg-white/12 font-semibold text-white",
    off: "text-white/85",
    iconOn: "text-aqua",
  },
  top: {
    nav: "border border-white/75 bg-page/86 dark:border-white/15 backdrop-blur-[10px] lg:top-4 lg:bottom-auto lg:h-[74px] lg:max-w-[1200px] lg:justify-end lg:gap-2 lg:rounded-[24px] lg:px-3",
    link: "lg:flex-none lg:gap-2.5 lg:px-5",
    on: "bg-teal/10 font-semibold text-accent dark:bg-white/10",
    off: "text-ink",
    iconOn: "text-accent",
  },
};

type MenuProps = {
  /** "side" for the owner and tenant, "top" for visitors. */
  look: keyof typeof looks;
  items: MenuItem[];
  active: string;
  /** Lights up at the bottom, when the open page has no button of its own there. */
  activeAtBottom?: string;
  /** The logo, and the account or the buttons at the end. Only on a computer. */
  top?: ReactNode;
  end?: ReactNode;
  /** Stay at the same place on the page after a tap. Only the test page needs it. */
  keepPlace?: boolean;
};

export function Menu({ look, items, active, activeAtBottom = active, top, end, keepPlace = false }: MenuProps) {
  const style = looks[look];
  const { t } = useWords();
  const isSide = look === "side";
  const width = !isSide ? "" : top ? "lg:w-[212px] xl:w-[248px]" : "lg:w-[212px]";

  return (
    <nav
      aria-label={t.menu.main}
      className={`print:hidden fixed inset-x-4 bottom-4 z-10 mx-auto flex h-[66px] max-w-[480px] items-center justify-between gap-1 rounded-[22px] px-1.5 sm:max-w-[640px] ${style.nav} ${width}`}
    >
      {top && <div className={`hidden lg:block ${isSide ? "" : "mr-auto"}`}>{top}</div>}
      {items.map(({ label, icon, href, group, only, badge }) => {
        const on = label === active;
        const onAtBottom = label === activeAtBottom;
        return (
          <div key={label} className={`h-[54px] flex-1 lg:h-auto lg:flex-none ${only === "bottom" ? "lg:hidden" : only === "side" ? "hidden lg:block" : ""}`}>
            {group && <p className="hidden px-4 pt-4 pb-1.5 text-[15px] leading-5 text-white/70 lg:block">{group}</p>}
            <Link
              href={href}
              scroll={!keepPlace}
              aria-current={on ? "page" : onAtBottom ? "true" : undefined}
              className={`press relative flex h-full flex-col items-center justify-center gap-1 rounded-[17px] text-sm leading-4 sm:flex-row sm:gap-2.5 sm:text-[17px] lg:h-12 ${style.link} ${on ? style.on : style.off} ${onAtBottom === on ? "" : onAtBottom ? "max-lg:bg-white/12 max-lg:font-semibold max-lg:text-white" : "max-lg:bg-transparent"}`}
            >
              <span className={on ? style.iconOn : onAtBottom ? "max-lg:text-aqua" : ""}>
                <Icon name={icon} />
              </span>
              <span className="sm:pt-1">{label}</span>
              {badge}
            </Link>
          </div>
        );
      })}
      {end && <div className={`hidden ${isSide ? "mt-auto pt-4 lg:block" : "gap-2 lg:flex"}`}>{end}</div>}
    </nav>
  );
}

/** How many tenants owe rent. On a phone it sits on the corner of the icon, on a computer at the end of the line. */
export function LateNumber({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="absolute top-0.5 left-1/2 ml-1 flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-[#ff85ab] px-1.5 pt-0.5 text-sm leading-none font-semibold text-[#12363c] sm:static sm:ml-0 lg:ml-auto">
      <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
      <span className="sr-only"> {count === 1 ? "1 tenant owes rent" : `${count} tenants owe rent`}</span>
    </span>
  );
}

/** People who wait for an answer. Aqua, because pink is only for rent that is owed. */
export function WaitingNumber({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="ml-auto flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-aqua px-1.5 pt-0.5 text-sm leading-none font-semibold text-[#12363c]">
      <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
      <span className="sr-only"> {count === 1 ? "1 person is waiting for your answer" : `${count} people are waiting for your answer`}</span>
    </span>
  );
}
