const looks = { page: "size-10 bg-page text-[17px] text-accent", menu: "size-10 bg-aqua text-[17px] text-[#12363c]", large: "size-[52px] bg-teal text-[23px] text-white" };

/** The first letter of a name. The name itself is always next to it. */
export function LetterCircle({ name, look = "page" }: { name: string; look?: keyof typeof looks }) {
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full pt-1 leading-none font-semibold ${looks[look]}`}>
      {[...name.trim()][0]?.toUpperCase()}
    </span>
  );
}
