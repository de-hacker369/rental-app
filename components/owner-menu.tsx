import Link from "next/link";
import type { MenuFacts } from "@/lib/menu-facts";
import { firstName } from "@/lib/words";
import { Icon } from "./icons";
import { LetterCircle } from "./letter-circle";

/** The logo and the name at the top of the side menu. */
export function MenuLogo() {
  return (
    <div className="flex items-center gap-3 border-b border-white/20 px-2 pb-4">
      <img src="/brand/mark-dark.svg" width={52} height={52} alt="" />
      <p className="pt-1 font-title text-[18px] leading-[23px] font-bold text-white">
        Prime
        <br />
        Rentals
      </p>
    </div>
  );
}

/** How many homes are rented. One piece for each home, or one long bar when there are many. */
export function RentedCard({ units, rented, empty }: MenuFacts) {
  const left = units - rented;
  const piece = "h-2 rounded-[4px]";
  return (
    <div className="rounded-[15px] bg-white/8 px-3.5 pt-3 pb-2.5 text-white">
      <p className="flex items-baseline justify-between gap-2 text-base leading-[22px]">
        <span className="font-medium">{units ? `${rented} of ${units} rented` : "No homes yet"}</span>
        {units > 0 && <span className="text-[15px] text-white/75">{Math.floor((rented / units) * 100)}%</span>}
      </p>
      {units > 0 && (
        <div aria-hidden="true" className="flex gap-1 py-1.5">
          {units <= 10 ? (
            Array.from({ length: units }, (_, i) => <span key={i} className={`${piece} grow ${i < rented ? "bg-aqua" : "border border-dashed border-white/60"}`} />)
          ) : (
            <>
              {rented > 0 && <span className={`${piece} bg-aqua`} style={{ flexGrow: rented }} />}
              {left > 0 && <span className={`${piece} min-w-3 border border-dashed border-white/60`} style={{ flexGrow: left }} />}
            </>
          )}
        </div>
      )}
      <p className="text-[15px] leading-5 text-white/75">{!units ? "Add your first one to begin" : !left ? "None is empty" : empty ? `${empty} is empty` : `${left} are empty`}</p>
    </div>
  );
}

export function AccountLink({ name, on }: { name: string; on: boolean }) {
  return (
    <Link href="/owner/account" aria-current={on ? "page" : undefined} className={`press mt-2 flex min-h-14 items-center gap-2.5 rounded-[15px] px-1.5 py-1.5 xl:gap-3 xl:px-2 text-white ${on ? "bg-white/12" : ""}`}>
      <LetterCircle name={name} look="menu" />
      <span className="min-w-0 grow">
        <span className="block truncate text-base leading-[21px] font-medium">{firstName(name)}</span>
        <span className="block text-[15px] leading-5 whitespace-nowrap text-white/75">Owner account</span>
      </span>
      <Icon name="next" />
    </Link>
  );
}
