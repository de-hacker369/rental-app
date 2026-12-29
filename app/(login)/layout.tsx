import Image from "next/image";
import type { ReactNode } from "react";

/** One column on a phone. On a computer the form sits next to a photo. */
export default function LogInLayout({ children }: { children: ReactNode }) {
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-2">
      <main className="mx-auto flex w-full max-w-[480px] flex-col px-4 pt-4 pb-8 lg:justify-center lg:py-12">{children}</main>
      <div className="relative m-4 ml-0 hidden overflow-hidden rounded-[26px] bg-teal lg:block">
        <Image src="/photos/tegeta-house.jpg" alt="" fill sizes="(min-width: 1024px) 50vw, 1px" className="object-cover" />
      </div>
    </div>
  );
}
