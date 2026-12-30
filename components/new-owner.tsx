import Image from "next/image";
import { firstName } from "@/lib/words";
import { ButtonLink } from "./button";
import { Card } from "./cards";
import { Icon } from "./icons";
import { Tag } from "./money-pieces";
import { PageTitle } from "./page-title";

const steps = [
  { title: "Add a home", words: "A house, an apartment or rooms.", later: false },
  { title: "Invite your tenant", words: "Send one link on WhatsApp. An empty home can go on the public list instead.", later: true },
  { title: "See the rent arrive", words: "Your tenant sends the payment, you confirm it, and both of you keep the receipt.", later: false },
];
const example = [62, 66, 80, 74, 90, 100];

/** The first page of an owner without homes. */
export function NewOwner({ name }: { name: string }) {
  return (
    <>
      <PageTitle title={`Welcome, ${firstName(name)}`}>Three small steps and your rent is under control.</PageTitle>
      <div className="grid gap-4 lg:grid-cols-[1.08fr_1fr]">
        <section className="on-dark relative flex min-h-[380px] flex-col justify-end overflow-hidden rounded-[26px] bg-bar text-white lg:min-h-[640px]">
          <Image src="/photos/mbezi-house.jpg" alt="" fill preload sizes="(min-width: 900px) 600px, 100vw" className="object-cover" />
          <div className="relative bg-linear-to-t from-[#08242c] from-35% via-[#08242c]/85 via-70% to-transparent px-5 pt-20 pb-5 lg:px-7 lg:pb-7">
            <h2 className="font-title text-[23px] leading-[30px] font-bold lg:text-[27px] lg:leading-[36px]">{"Start with one\u00a0home"}</h2>
            <p className="pt-1.5 pb-5 text-pretty text-[17px] leading-[24px]">You need the name, the area, the map link and the rent. You can add photos later.</p>
            <ButtonLink href="/owner/homes/new">
              <span className="-mt-1">
                <Icon name="plus" />
              </span>
              Add your first home
            </ButtonLink>
          </div>
        </section>
        <Card className="flex flex-col pb-5">
          <h2 className="pb-3 text-[19px] leading-[26px] font-semibold">How it works</h2>
          <ol className="divide-y divide-line border-t border-line">
            {steps.map(({ title, words, later }, i) => (
              <li key={title} className="flex gap-4 py-5">
                <span aria-hidden="true" className={`flex size-10 shrink-0 items-center justify-center rounded-full pt-1 text-[17px] leading-none font-semibold ${i ? "bg-page text-accent" : "bg-teal text-white"}`}>
                  {i + 1}
                </span>
                <div className="flex flex-col items-start gap-1">
                  <h3 className="text-[18px] leading-6 font-semibold">{title}</h3>
                  <p className="text-pretty text-base leading-[22px] text-soft">{words}</p>
                  {later && <Tag>Coming soon</Tag>}
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-auto rounded-[18px] bg-page px-4 pt-3.5 pb-4">
            <div className="flex items-center justify-between gap-3 pb-3">
              <h3 className="text-[17px] leading-[23px] font-medium">Later you will see your profit&nbsp;here</h3>
              <Tag>Example</Tag>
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
