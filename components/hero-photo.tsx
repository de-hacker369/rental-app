import Image from "next/image";
import { widePhoto } from "@/lib/wide-photo";

/**
 * The wide photo on a computer. A photo that is smaller than its place keeps its real size, so it stays sharp.
 * The space beside it shows the same photo, out of focus. Only a computer downloads the big one.
 */
export function HeroPhoto({ src, slower }: { src: string; /** Only on a guest page: the photo moves slower than the page. The dark part below the words stays. */ slower?: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-0">
      <div className={`absolute inset-0 ${slower ? "move-slower" : ""}`}>
        <Image src={src} alt="" fill sizes="64px" className="scale-110 object-cover blur-xl" />
        <picture className="absolute inset-y-0 right-0 flex max-w-full items-center">
          <source media="(min-width: 900px)" srcSet={widePhoto(src)} />
          <img src="data:," alt="" className="hero-photo h-auto min-h-full w-auto max-w-full object-cover" />
        </picture>
      </div>
      <div className="absolute inset-0 bg-linear-to-t from-[#082e3a]/95 via-[#082e3a]/55 via-45% to-transparent" />
    </div>
  );
}
