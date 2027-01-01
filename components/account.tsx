"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { logOut } from "@/app/(login)/actions";
import { Button } from "./button";
import { Card } from "./cards";
import { DetailsForm } from "./details-form";
import { Icon, type IconName } from "./icons";
import { LanguageRow, useWords } from "./language";
import { LetterCircle } from "./letter-circle";
import { PageTitle } from "./page-title";
import { TopRow } from "./top-row";

type Role = "owner" | "tenant";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="px-1 text-[19px] leading-[26px] font-semibold">{title}</h2>
      <ul className="divide-y divide-line rounded-[22px] bg-card px-5">{children}</ul>
    </section>
  );
}

const line = "flex min-h-[58px] items-center gap-3.5 text-[17px] leading-[23px]";

/** One line that opens a page. "outside" opens it in a new tab, so what you were doing stays open. */
function Row({ href, icon, outside = false, children }: { href: string; icon: IconName; outside?: boolean; children: ReactNode }) {
  const { account: words } = useWords().t;
  return (
    <li>
      <Link href={href} {...(outside && { target: "_blank", rel: "noopener" })} className={`press ${line} font-medium`}>
        <span className="text-accent">
          <Icon name={icon} />
        </span>
        <span className="grow pt-1">{children}</span>
        <span className="text-soft">
          <Icon name={outside ? "outside" : "next"} />
        </span>
        {outside && <span className="sr-only">{words.newTab}</span>}
      </Link>
    </li>
  );
}

/** The language, Help, the two texts, and for someone with an account "Delete account", which does nothing yet. */
export function AccountLists({ help, hasAccount = false }: { help: string; hasAccount?: boolean }) {
  const { account: words } = useWords().t;
  return (
    <>
      <Group title={words.app}>
        <LanguageRow className={line} />
        <Row href={help} icon="help">
          {words.help}
        </Row>
      </Group>
      <Group title={words.rules}>
        <Row href="/privacy" icon="lock" outside>
          {words.privacy}
        </Row>
        <Row href="/terms" icon="doc" outside>
          {words.terms}
        </Row>
        {hasAccount && (
          <li className={`${line} flex-wrap gap-x-2.5! gap-y-1 py-2 text-soft`}>
            <Icon name="bin" />
            <span className="grow pt-1">{words.remove}</span>
            <span className="rounded-full bg-page px-2.5 pt-1.5 pb-1 text-[15px] leading-5">{words.later}</span>
          </li>
        )}
      </Group>
    </>
  );
}

type AccountProps = { role: Role; about: string; name: string; phone: string };

/** On a phone "Edit" opens a page with the form. From a tablet the form is on the page itself. */
export function Account({ role, about, name, phone }: AccountProps) {
  const { account: words } = useWords().t;
  return (
    <>
      <PageTitle top title={words.yours}>
        {about}
      </PageTitle>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Card className="flex items-center gap-3.5 pb-5 sm:hidden">
          <LetterCircle name={name} look="large" />
          <p className="min-w-0 grow">
            <span className="block pt-1 text-[19px] leading-[25px] font-semibold wrap-anywhere">{name}</span>
            <span className="block text-base leading-[22px] text-soft">{phone}</span>
          </p>
          <Link href={`/${role}/account/details`} className="press flex min-h-11 min-w-11 items-center justify-center px-1 pt-1 text-[17px] font-semibold text-accent">
            {words.edit}
          </Link>
        </Card>
        <section className="hidden flex-col gap-2.5 sm:flex">
          <h2 className="px-1 text-[19px] leading-[26px] font-semibold">{words.details}</h2>
          <Card className="pb-5">
            <DetailsForm name={name} phone={phone} />
          </Card>
        </section>
        <div className="flex flex-col gap-5 sm:gap-4">
          <AccountLists help={`/${role}/account/help`} hasAccount />
          <form action={logOut}>
            <Button look="second" type="submit">
              {words.logOut}
            </Button>
          </form>
        </div>
      </div>
    </>
  );
}

/** "Edit" on a phone. */
export function YourDetails({ role, name, phone }: Omit<AccountProps, "about">) {
  const { account: words } = useWords().t;
  return (
    <>
      <TopRow href={`/${role}/account`} label={words.back} />
      <PageTitle title={words.details}>{role === "owner" ? words.ownerDetails : words.tenantDetails}</PageTitle>
      <Card className="pb-5 sm:max-w-[480px]">
        <DetailsForm name={name} phone={phone} />
      </Card>
    </>
  );
}
