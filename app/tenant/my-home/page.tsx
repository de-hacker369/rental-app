import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { Icon, type IconName } from "@/components/icons";
import { LetterCircle } from "@/components/letter-circle";
import { PageTitle } from "@/components/page-title";
import { ShareButton } from "@/components/share-button";
import { ThemeButton } from "@/components/theme-switch";
import { TopRow } from "@/components/top-row";
import { getWords } from "@/lib/get-words";
import { getMyHome, type MyHome } from "@/lib/my-home";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { callLink, whatsAppLink } from "@/lib/phone";
import { getAfterMovingOut, getMyTenancies } from "@/lib/tenancies";
import { firstName } from "@/lib/words";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.myHome.page };
}

/** On a computer the owner is also in the menu, but there the buttons are small. */
async function Owner({ owner, children }: { owner: NonNullable<MyHome["owner"]>; children?: ReactNode }) {
  const { t } = await getWords();
  const button = "gap-2 sm:text-[17px] [&>svg]:-mt-1";
  return (
    <Card className="flex flex-col gap-4 pb-5">
      <div className="flex items-center gap-3.5">
        <LetterCircle name={owner.name} />
        <div className="min-w-0">
          <h2 className="text-[15px] leading-5 text-soft">{t.myHome.owner}</h2>
          <p className="truncate text-[21px] leading-7 font-semibold">{owner.name}</p>
        </div>
      </div>
      {owner.phone && (
        <>
          <p className="text-[17px] leading-[23px]">{owner.phone}</p>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3">
            <ButtonLink look="second" href={callLink(owner.phone)} className={button}>
              <Icon name="call" /> {t.common.call}
            </ButtonLink>
            <ButtonLink href={whatsAppLink(owner.phone)} target="_blank" rel="noopener noreferrer" className={button}>
              <Icon name="chat" /> WhatsApp
            </ButtonLink>
          </div>
        </>
      )}
      {children}
    </Card>
  );
}

async function Top({ children }: { children?: ReactNode }) {
  const { myHome: say } = (await getWords()).t;
  return (
    <>
      <div className="lg:hidden">
        <TopRow href="/tenant" label={say.back} />
      </div>
      <div className="flex items-start justify-between gap-4">
        <PageTitle title={say.page}>{children}</PageTitle>
        <div className="hidden lg:block">
          <ThemeButton />
        </div>
      </div>
    </>
  );
}

export default async function MyHomePage() {
  const words = await getWords();
  const { t, fullDate } = words;
  const { myHome: say } = t;
  const person = await only("tenant");
  const home = await getMyHome(person.id);
  if (!home) redirect("/tenant"); // someone who only applied has no home yet

  const { owner, movedOutOn, facts, photo, area, mapLink } = home;
  const place = homePlace(home, words);
  if (movedOutOn) {
    const [last] = await getMyTenancies(person.id);
    const after = last && (await getAfterMovingOut(last.id));
    const phone = after?.phone ?? null;
    const name = after?.owner ?? owner?.name;
    return (
      <>
        <Top>{place}</Top>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <Card className="flex flex-col gap-4 pb-5">
            <div>
              <h2 className="text-base leading-[22px] text-soft">{say.movedOut}</h2>
              <p className="text-[27px] leading-9 font-semibold">{fullDate(movedOutOn)}</p>
              <p className="text-base leading-[22px] text-soft">{say.movedIn(fullDate(home.start))}</p>
            </div>
            <ButtonLink look="second" href="/tenant">
              {say.receipts}
            </ButtonLink>
          </Card>
          {name && (
            <Owner owner={{ name, phone }}>
              <p className="text-[17px] leading-[23px] text-soft">{phone ? say.mapGone : say.bothGone}</p>
            </Owner>
          )}
        </div>
      </>
    );
  }

  const rows: { icon: IconName; label: string; value: string | null | undefined }[] = facts
    ? [
        { icon: "water", label: say.water, value: facts.water },
        { icon: "power", label: say.electricity, value: facts.meter && (facts.meter === "own" ? say.ownMeter : say.sharedMeter) },
        { icon: "fence", label: say.security, value: facts.security },
        { icon: "bed", label: say.size, value: say.sizeIs(facts.bedrooms, facts.bathrooms) },
        { icon: "car", label: say.parking, value: facts.parking ? say.withParking : say.noParking },
      ]
    : [];

  return (
    <>
      <Top>{place}</Top>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr] xl:grid-cols-[1.8fr_1fr]">
        <div className="flex flex-col gap-4">
          <div className="relative aspect-[3/2] overflow-hidden rounded-[26px] bg-bar xl:min-h-[420px] xl:grow">
            {photo && <Image src={photo} alt={say.outside(home.homeName)} fill preload sizes="(min-width: 900px) 760px, 100vw" className="object-cover" />}
          </div>
          {owner && <Owner owner={owner} />}
        </div>
        <Card className="flex flex-col gap-3 pb-5">
          <div className="border-b border-line pb-3">
            <h2 className="text-base leading-[22px] text-soft">{say.where}</h2>
            <p className="text-[21px] leading-7 font-semibold">{area}</p>
          </div>
          <dl className="flex grow flex-col divide-y divide-line">
            {rows.map(
              ({ icon, label, value }) =>
                value && (
                  <div key={label} className="flex grow items-center gap-3.5 py-3">
                    <span className="text-accent">
                      <Icon name={icon} />
                    </span>
                    <div className="flex min-w-0 flex-col-reverse">
                      <dt className="text-[15px] leading-5 text-soft">{label}</dt>
                      <dd className="text-[17px] leading-[23px] font-semibold break-words">{value}</dd>
                    </div>
                  </div>
                ),
            )}
          </dl>
          {mapLink && (
            <>
              <ButtonLink href={mapLink} target="_blank" rel="noopener noreferrer" className="[&>svg]:-mt-1">
                <Icon name="pin" /> {say.map}
              </ButtonLink>
              <ShareButton wide text={`${place}, ${area}\n${mapLink}`} label={say.share} />
            </>
          )}
        </Card>
      </div>
    </>
  );
}
