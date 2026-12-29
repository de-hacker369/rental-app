import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { PageTitle } from "@/components/page-title";
import { getPersonOrVisitor } from "@/lib/person";
import { LogInForm } from "./log-in-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LogInPage() {
  const person = await getPersonOrVisitor();
  if (person) redirect(`/${person.role}`);

  return (
    <div className="relative -mx-4 -mt-4 -mb-8 flex min-h-dvh flex-col lg:m-0 lg:min-h-0 lg:gap-5">
      {/* On a phone the photo takes the space that is left, so the form always fits. On a computer the layout shows one at the side. */}
      <div className="fade-down relative max-h-[min(75vw,360px)] min-h-[104px] flex-1 lg:hidden">
        <Image src="/photos/kigamboni-house.jpg" alt="" fill loading="eager" fetchPriority="high" quality={90} sizes="(min-width: 1024px) 1px, (min-width: 480px) 480px, 100vw" className="object-cover object-[38%_30%]" />
      </div>
      <div className="absolute top-4 left-4 lg:static">
        <BackLink href="/" />
      </div>
      <div className="relative flex flex-col gap-4 px-5 pb-6 lg:gap-5 lg:p-0">
        <PageTitle title="Welcome back">Log in to see your homes or your rent</PageTitle>
        <LogInForm />
      </div>
    </div>
  );
}
