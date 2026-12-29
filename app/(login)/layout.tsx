import Image from "next/image";
import type { ReactNode } from "react";

/** One column on a phone. On a tablet and a computer the form sits next to a photo. */
export default function LogInLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto sm:grid sm:min-h-dvh sm:max-w-[1180px] sm:grid-cols-[1fr_minmax(0,38%)] lg:grid-cols-[1fr_minmax(0,580px)] sm:items-center">
      <main className="mx-auto flex w-full max-w-[480px] flex-col px-4 pt-4 pb-8 sm:max-w-[448px] sm:py-12">{children}</main>
      {/* The photo is 580 by 870, so it never gets bigger than that and stays sharp. */}
      <div className="fade-side relative hidden h-dvh max-h-[870px] sm:block">
        <Image src="/photos/tegeta-house.jpg" alt="" fill quality={90} sizes="(min-width: 600px) 580px, 1px" className="object-cover" />
      </div>
    </div>
  );
}
