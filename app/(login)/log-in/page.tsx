import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { Logo } from "@/components/logo";
import { PageTitle } from "@/components/page-title";
import { getPersonOrVisitor } from "@/lib/person";
import { LogInForm } from "./log-in-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LogInPage() {
  const person = await getPersonOrVisitor();
  if (person) redirect(`/${person.role}`);

  return (
    <div className="relative -mx-4 -mt-4 -mb-8 flex min-h-dvh flex-col sm:m-0 sm:min-h-0 sm:gap-5">
      {/* On a phone the photo takes the space that is left, so the form always fits. On a bigger screen the layout shows one at the side. */}
      <div className="fade-down relative max-h-[min(75vw,360px)] min-h-[104px] flex-1 sm:hidden">
        <Image src="/photos/kigamboni-house.jpg" alt="" fill loading="eager" fetchPriority="high" quality={90} sizes="(min-width: 600px) 1px, 100vw" className="object-cover object-[38%_30%]" />
      </div>
      <div className="absolute top-4 left-4 sm:static">
        <BackLink href="/" />
      </div>
      <div className="relative flex flex-col gap-4 px-5 pb-6 sm:gap-5 sm:p-0">
        <p className="-mb-2 flex items-center gap-2.5 px-1 font-title text-[17px] leading-[22px] font-bold">
          <Logo part="mark" width={40} alt="" />
          Prime Rentals
        </p>
        <PageTitle title="Welcome back">Log in to see your homes or your rent</PageTitle>
        <LogInForm />
      </div>
    </div>
  );
}
