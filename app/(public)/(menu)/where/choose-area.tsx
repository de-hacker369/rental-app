"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AreaSearch } from "@/components/area-search";
import { BackLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Choices } from "@/components/choices";
import { PageTitle } from "@/components/page-title";
import { areasNow, countHomes, type Filters, type Listing, writeFilters } from "@/lib/find-homes";

const tile = "press relative flex h-[148px] flex-col justify-end overflow-hidden rounded-[20px] bg-bar p-3.5 text-white sm:h-[190px]";

export function ChooseArea({ homes }: { homes: Listing[] }) {
  const [type, setType] = useState<Filters["type"]>("");
  const fitting = homes.filter((home) => !type || home.type === type);
  const now = areasNow(fitting);

  return (
    <>
      <div className="lg:hidden">
        <BackLink href="/" />
      </div>
      <PageTitle title="Where do you want to live?">Choose an area, or type one</PageTitle>
      <AreaSearch now={now} more={{ type }} label="Area" hideLabel placeholder={now.slice(0, 3).map(({ name }) => name).join(", ")} className="sm:max-w-[560px]" />
      <h2 className="px-1 text-[19px] leading-[26px] font-semibold">Areas with homes now</h2>
      {now.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
          {now.map(({ name, words, photo }) => (
            <li key={name}>
              <Link href={writeFilters({ area: name, type })} className={tile}>
                {photo && <Image src={photo} alt="" fill sizes="(min-width: 1200px) 290px, (min-width: 600px) 33vw, 50vw" className="object-cover" />}
                <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-[#082e3a]/95 via-[#082e3a]/60 via-40% to-transparent to-75%" />
                <span className="relative text-[18px] leading-6 font-semibold wrap-anywhere">{name}</span>
                <span className="relative text-[15px] leading-5 text-balance">{words}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href={writeFilters({ type })} className={tile}>
              <span className="text-[18px] leading-6 font-semibold">All of Dar es Salaam</span>
              <span className="text-[15px] leading-5">See all {countHomes(fitting)}</span>
            </Link>
          </li>
        </ul>
      ) : (
        <Card>
          <p className="text-[17px] leading-[23px]">{type ? "Nothing free of this kind today" : "Nothing free today"}</p>
        </Card>
      )}
      <Choices
        label="What are you looking for?"
        name="type"
        wrap
        value={type}
        options={[
          { value: "", label: "Anything" },
          { value: "rooms", label: "Room" },
          { value: "house", label: "House" },
          { value: "apartment", label: "Apartment" },
        ]}
        onChange={setType}
      />
    </>
  );
}
