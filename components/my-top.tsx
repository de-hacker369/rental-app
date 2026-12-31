import Link from "next/link";
import { PhotoTop } from "./cards";
import { HeroPhoto } from "./hero-photo";
import { Icon } from "./icons";
import { keepLastTwoTogether } from "./page-title";
import { ThemeButton } from "./theme-switch";

type Props = { title: string; place: string; area: string | null; photo?: string; link?: { href: string; words: string } };

/** The top of the tenant's pages. On a phone and a tablet the glass card on the photo, on a computer the wide photo with the words on it. */
export function MyTop({ title, place, area, photo, link }: Props) {
  return (
    <>
      <div className="lg:hidden">
        <PhotoTop photo={photo}>
          <div className={`pt-4 ${link ? "pb-1" : "pb-3"}`}>
            <h1 className="font-title text-[21px] leading-[26px] font-bold break-words">{keepLastTwoTogether(title)}</h1>
            <div className="flex flex-wrap items-center justify-between gap-x-4 text-base leading-[22px]">
              <p>{place}</p>
              {link && (
                <Link href={link.href} className="flex min-h-11 items-center font-semibold underline underline-offset-4">
                  {link.words}
                </Link>
              )}
            </div>
          </div>
        </PhotoTop>
      </div>
      <header className="on-dark relative hidden h-[290px] items-end justify-between gap-6 overflow-hidden rounded-[26px] bg-bar p-6 text-white lg:flex">
        {photo && <HeroPhoto src={photo} />}
        <div className="relative min-w-0">
          <h1 className="font-title text-[32px] leading-10 font-bold break-words">{keepLastTwoTogether(title)}</h1>
          <p className="text-[19px] leading-[26px]">{[place, area].filter(Boolean).join(", ")}</p>
        </div>
        <div className="relative flex shrink-0 gap-3">
          {link && (
            <Link href={link.href} className="press flex min-h-12 items-center gap-2.5 rounded-[15px] bg-white px-4 pt-0.5 text-[17px] font-semibold text-[#0f766e]">
              <Icon name="key" />
              <span className="pt-0.5">{link.words}</span>
            </Link>
          )}
          <ThemeButton look="photo" />
        </div>
      </header>
    </>
  );
}
