const looks = { page: "bg-page text-accent", menu: "bg-aqua text-[#12363c]" };

/** The first letter of a name. The name itself is always next to it. */
export function LetterCircle({ name, look = "page" }: { name: string; look?: keyof typeof looks }) {
  return (
    <span aria-hidden="true" className={`flex size-10 shrink-0 items-center justify-center rounded-full pt-1 text-[17px] leading-none font-semibold ${looks[look]}`}>
      {[...name.trim()][0]?.toUpperCase()}
    </span>
  );
}
