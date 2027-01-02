"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AreaSearch } from "@/components/area-search";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { useWords } from "@/components/language";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { areasNow, countHomes, type Filters, type Listing, writeFilters } from "@/lib/find-homes";

const tile = "press relative flex h-[148px] flex-col justify-end overflow-hidden rounded-[20px] bg-bar p-3.5 text-white sm:h-[190px]";

export function ChooseArea({ homes }: { homes: Listing[] }) {
  const words = useWords();
  const { t } = words;
  const [type, setType] = useState<Filters["type"]>("");
  const fitting = homes.filter((home) => !type || home.type === type);
  const now = areasNow(fitting, words);

  return (
    <>
      <div className="lg:hidden">
        <TopRow href="/" />
      </div>
      <PageTitle title={t.where.title}>{t.where.about}</PageTitle>
      <AreaSearch now={now} more={{ type }} label={t.where.area} hideLabel placeholder={now.slice(0, 3).map(({ name }) => name).join(", ")} className="sm:max-w-[560px]" />
      <h2 className="px-1 text-[19px] leading-[26px] font-semibold">{t.where.now}</h2>
      {now.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
          {now.map(({ name, words: homesHere, photo }) => (
            <li key={name}>
              <Link href={writeFilters({ area: name, type })} className={tile}>
                {photo && <Image src={photo} alt="" fill sizes="(min-width: 1200px) 290px, (min-width: 600px) 33vw, 50vw" className="object-cover" />}
                <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-[#082e3a]/95 via-[#082e3a]/60 via-40% to-transparent to-75%" />
                <span className="relative text-[18px] leading-6 font-semibold wrap-anywhere">{name}</span>
                <span className="relative text-[15px] leading-5 text-balance">{homesHere}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={writeFilters({ type })} className={tile}>
              <span className="text-[18px] leading-6 font-semibold">{t.where.everywhere}</span>
              <span className="text-[15px] leading-5">{t.where.seeAll(countHomes(fitting))}</span>
            </Link>
          </li>
        </ul>
      ) : (
        <Card>
          <p className="text-[17px] leading-[23px]">{type ? t.where.nothingOfKind : t.where.nothing}</p>
        </Card>
      )}
      <Choices
        label={t.where.looking}
        name="type"
        wrap
        value={type}
        options={[
          { value: "", label: t.where.anything },
          { value: "rooms", label: t.kinds.rooms },
          { value: "house", label: t.kinds.house },
          { value: "apartment", label: t.kinds.apartment },
        ]}
        onChange={setType}
      />
    </>
  );
}
