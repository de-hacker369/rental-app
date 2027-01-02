import Image from "next/image";
import type { Words } from "@/lib/speak";
import { firstName } from "@/lib/words";
import { ButtonLink } from "./button";
import { Card } from "./cards";
import { Icon } from "./icons";
import { Tag } from "./money-pieces";
import { PageTitle } from "./page-title";

const example = [62, 66, 80, 74, 90, 100];

/** The first page of an owner without homes. */
export function NewOwner({ name, words: { t } }: { name: string; words: Words }) {
  const say = t.newOwner;
  const steps = [
    { title: say.home, words: say.homeWords },
    { title: say.invite, words: say.inviteWords },
    { title: say.arrive, words: say.arriveWords },
  ];
  return (
    <>
      <PageTitle top title={say.welcome(firstName(name))}>{say.about}</PageTitle>
      <div className="grid gap-4 lg:grid-cols-[1.08fr_1fr]">
        <section className="on-dark relative flex min-h-[380px] flex-col justify-end overflow-hidden rounded-[26px] bg-bar text-white lg:min-h-[640px]">
          <Image src="/photos/mbezi-house.jpg" alt="" fill preload sizes="(min-width: 900px) 600px, 100vw" className="object-cover" />
          <div className="relative bg-linear-to-t from-[#08242c] from-35% via-[#08242c]/85 via-70% to-transparent px-5 pt-20 pb-5 lg:px-7 lg:pb-7">
            <h2 className="font-title text-[23px] leading-[30px] font-bold lg:text-[27px] lg:leading-[36px]">{say.start}</h2>
            <p className="pt-1.5 pb-5 text-pretty text-[17px] leading-[24px]">{say.need}</p>
            <ButtonLink href="/owner/homes/new">
              <span className="-mt-1">
                <Icon name="plus" />
              </span>
              {say.add}
            </ButtonLink>
          </div>
        </section>
        <Card className="flex flex-col pb-5">
          <h2 className="pb-3 text-[19px] leading-[26px] font-semibold">{say.how}</h2>
          <ol className="divide-y divide-line border-t border-line">
            {steps.map(({ title, words }, i) => (
              <li key={title} className="flex gap-4 py-5">
                <span aria-hidden="true" className={`flex size-10 shrink-0 items-center justify-center rounded-full pt-1 text-[17px] leading-none font-semibold ${i ? "bg-page text-accent" : "bg-teal text-white"}`}>
                  {i + 1}
                </span>
                <div className="flex flex-col items-start gap-1">
                  <h3 className="text-[18px] leading-6 font-semibold">{title}</h3>
                  <p className="text-pretty text-base leading-[22px] text-soft">{words}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-auto rounded-[18px] bg-page px-4 pt-3.5 pb-4">
            <div className="flex items-center justify-between gap-3 pb-3">
              <h3 className="text-[17px] leading-[23px] font-medium">{say.later}</h3>
              <Tag>{say.example}</Tag>
            </div>
            <div aria-hidden="true" className="flex h-[84px] items-end gap-2">
              {example.map((height, i) => (
                <span key={i} className="grow rounded-[7px] bg-accent opacity-55" style={{ height: `${height}%` }} />
              ))}
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
