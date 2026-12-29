import Link from "next/link";
import { Icon, type IconName } from "./icons";

export type MenuItem = { label: string; icon: IconName; href: string };

// On a phone both menus float at the bottom. On a tablet they are wider, with the words next to the icons. On a computer the dark one becomes
// a side menu and the light one a top menu.
const looks = {
  side: {
    nav: "on-dark border border-bar-edge bg-bar lg:inset-y-4 lg:right-auto lg:left-4 lg:mx-0 lg:h-auto lg:w-[212px] lg:flex-col lg:justify-start lg:gap-1.5 lg:px-3 lg:py-5",
    link: "lg:w-full lg:flex-none lg:justify-start lg:gap-3 lg:rounded-[13px] lg:px-4",
    on: "font-semibold text-white lg:bg-white/10",
    off: "text-white/85",
    iconOn: "text-aqua",
  },
  top: {
    nav: "border border-white/75 bg-page/86 dark:border-white/15 backdrop-blur-[10px] lg:top-4 lg:bottom-auto lg:max-w-[1040px] lg:justify-end lg:gap-2 lg:px-3",
    link: "lg:flex-none lg:gap-2.5 lg:px-5",
    on: "font-semibold text-accent",
    off: "text-ink",
    iconOn: "text-accent",
  },
};

type MenuProps = {
  /** "side" for the owner and tenant, "top" for visitors. */
  look: keyof typeof looks;
  items: MenuItem[];
  active: string;
  /** Stay at the same place on the page after a tap. Only the test page needs it. */
  keepPlace?: boolean;
};

export function Menu({ look, items, active, keepPlace = false }: MenuProps) {
  const style = looks[look];

  return (
    <nav
      aria-label="Main menu"
      className={`fixed inset-x-4 bottom-4 z-10 mx-auto flex h-[66px] max-w-[480px] sm:max-w-[640px] items-center justify-between rounded-[22px] px-2 ${style.nav}`}
    >
      {items.map(({ label, icon, href }) => {
        const on = label === active;
        return (
          <Link
            key={label}
            href={href}
            scroll={!keepPlace}
            aria-current={on ? "page" : undefined}
            className={`press flex h-[58px] flex-1 flex-col items-center justify-center gap-1 text-sm leading-4 sm:flex-row sm:gap-2.5 sm:text-[17px] lg:h-12 ${style.link} ${on ? style.on : style.off}`}
          >
            <span className={on ? style.iconOn : ""}>
              <Icon name={icon} />
            </span>
            <span className="sm:pt-1">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
