import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { BackLink, ButtonLink } from "@/components/button";
import { Logo } from "@/components/logo";
import { PageTitle } from "@/components/page-title";
import { WithLinks } from "@/components/with-links";
import { appName } from "@/lib/app-name";
import { getWords } from "@/lib/get-words";
import { getPersonOrVisitor } from "@/lib/person";
import { Corner } from "../corner";
import { LogInForm } from "./log-in-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.login.page };
}

export default async function LogInPage() {
  const [person, { t }] = await Promise.all([getPersonOrVisitor(), getWords()]);
  if (person) redirect(`/${person.role}`);

  return (
    <div className="relative -mx-4 -mt-4 -mb-8 flex min-h-dvh flex-col sm:static sm:m-0 sm:min-h-0">
      {/* On a phone the photo takes the space that is left, so the form always fits. On a bigger screen the layout shows one. */}
      <div className="fade-down relative max-h-[min(75vw,360px)] min-h-[104px] tiny:min-h-[60px] flex-1 sm:hidden">
        <Image src="/photos/kigamboni-house.jpg" alt="" fill loading="eager" fetchPriority="high" quality={90} sizes="(min-width: 600px) 1px, 100vw" className="object-cover object-[38%_30%]" />
      </div>
      <div className="absolute top-4 left-4 sm:contents">
        <Corner>
          <BackLink href="/" />
        </Corner>
      </div>
      <div className="relative flex flex-col gap-4 px-5 pb-6 short:gap-2.5 short:pb-3 tiny:pb-0 sm:static sm:gap-5 sm:p-0 sm:[&_h1]:text-[32px] sm:[&_h1]:leading-10 sm:[&_header]:px-0">
        <p className="-mb-2 flex items-center gap-2.5 px-1 font-title sm:px-0 text-[17px] leading-[22px] font-bold sm:mb-0 sm:text-[22px]">
          <Logo part="mark" width={40} alt="" />
          {appName}
        </p>
        <PageTitle title={t.login.title}>{t.login.about}</PageTitle>
        <LogInForm />
        <p className="flex items-center gap-4 text-[17px] leading-[22px] text-soft before:h-px before:grow before:bg-line after:h-px after:grow after:bg-line max-sm:-my-1 tiny:hidden">{t.login.or}</p>
        <ButtonLink look="second" href="/where" className="border-accent!">
          {t.login.guest}
        </ButtonLink>
        <p className="-my-2 max-sm:-mx-5 text-center text-base leading-[22px] text-soft short:-my-1.5 tiny:-mt-2.5 tiny:mb-0">
          <WithLinks words={t.bottom.logIn} className="inline-flex min-h-11 items-center pt-0.5" />
        </p>
      </div>
    </div>
  );
}
