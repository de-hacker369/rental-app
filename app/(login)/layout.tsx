import Image from "next/image";
import type { ReactNode } from "react";
import { LanguageButton } from "@/components/language";
import { ThemeButton } from "@/components/theme-switch";
import { appName } from "@/lib/app-name";

/**
 * One column on a phone. On a wide screen the photo fills it, with the form in a card on the left.
 * On a tall screen (a tablet, or "Desktop site" on a phone) the photo is on top and the card lies over its edge.
 */
export default function LogInLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate sm:min-h-dvh tall:pt-[calc(max(42dvh,340px)-120px)] tall:pb-8 wide:flex wide:items-center">
      <div className="absolute inset-x-0 top-0 -z-10 hidden overflow-hidden bg-bar sm:block tall:h-[42dvh] tall:min-h-[340px] wide:h-full">
        <Image src="/photos/tegeta-house-wide.jpg" alt="" fill quality={90} loading="eager" sizes="(min-width: 600px) max(100vw, 178vh), 1px" className="object-cover object-[72%_50%]" />
        <div aria-hidden="true" className="absolute inset-0 dark:bg-[#08242c]/35 wide:bg-linear-to-r wide:from-[#08242c]/80 wide:via-[#08242c]/15 wide:via-55% wide:to-transparent" />
        <p className="absolute right-10 bottom-10 hidden text-right text-white [text-shadow:0_1px_8px_rgb(8_36_44/90%)] wide:block">
          <span className="block font-title text-[26px] leading-8 font-bold">{appName}</span>
          <span className="block text-[17px] leading-6">Where Comfort Meets Home</span>
        </p>
      </div>
      <div className="absolute top-4 right-4 z-10 flex gap-3 sm:top-7 sm:right-7">
        <LanguageButton />
        <ThemeButton />
      </div>
      <main className="mx-auto flex w-full max-w-[480px] flex-col px-4 pt-4 pb-8 sm:max-w-[640px] sm:rounded-[30px] sm:bg-card sm:px-10 sm:py-9 tall:shadow-xl wide:my-7 flat:my-3! wide:ml-[max(96px,6.6vw)] wide:max-w-[480px]">
        {children}
      </main>
    </div>
  );
}
