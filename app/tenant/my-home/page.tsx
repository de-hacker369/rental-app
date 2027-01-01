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
import { getMyHome, type MyHome } from "@/lib/my-home";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { callLink, whatsAppLink } from "@/lib/phone";
import { getAfterMovingOut, getMyTenancies } from "@/lib/tenancies";
import { count, firstName, fullDate } from "@/lib/words";

export const metadata: Metadata = { title: "My home" };

/** On a computer the owner is also in the menu, but there the buttons are small. */
function Owner({ owner, children }: { owner: NonNullable<MyHome["owner"]>; children?: ReactNode }) {
  const button = "gap-2 sm:text-[17px] [&>svg]:-mt-1";
  return (
    <Card className="flex flex-col gap-4 pb-5">
      <div className="flex items-center gap-3.5">
        <LetterCircle name={owner.name} />
        <div className="min-w-0">
          <h2 className="text-[15px] leading-5 text-soft">Your owner</h2>
          <p className="truncate text-[21px] leading-7 font-semibold">{owner.name}</p>
        </div>
      </div>
      {owner.phone && (
        <>
          <p className="text-[17px] leading-[23px]">{owner.phone}</p>
          <div className="grid grid-cols-2 gap-3">
            <ButtonLink look="second" href={callLink(owner.phone)} className={button}>
              <Icon name="call" /> Call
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

const Top = ({ children }: { children?: ReactNode }) => (
  <>
    <div className="lg:hidden">
      <TopRow href="/tenant" label="Back to My rent" />
    </div>
    <div className="flex items-start justify-between gap-4">
      <PageTitle title="My home">{children}</PageTitle>
      <div className="hidden lg:block">
        <ThemeButton />
      </div>
    </div>
  </>
);

export default async function MyHomePage() {
  const person = await only("tenant");
  const home = await getMyHome(person.id);
  if (!home) redirect("/tenant"); // someone who only applied has no home yet

  const { owner, movedOutOn, facts, photo, area, mapLink } = home;
  const place = homePlace(home);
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
              <h2 className="text-base leading-[22px] text-soft">You moved out on</h2>
              <p className="text-[27px] leading-9 font-semibold">{fullDate(movedOutOn)}</p>
              <p className="text-base leading-[22px] text-soft">You moved in on {fullDate(home.start)}</p>
            </div>
            <ButtonLink look="second" href="/tenant">
              See my receipts
            </ButtonLink>
          </Card>
          {name && (
            <Owner owner={{ name, phone }}>
              <p className="text-[17px] leading-[23px] text-soft">{phone ? "The map is only for tenants who live there now." : "The phone number and the map are only for tenants who live there now."}</p>
            </Owner>
          )}
        </div>
      </>
    );
  }

  const rows: { icon: IconName; label: string; value: string | null | undefined }[] = facts
    ? [
        { icon: "water", label: "Water", value: facts.water },
        { icon: "power", label: "Electricity", value: facts.meter && (facts.meter === "own" ? "Its own LUKU" : "Shared meter") },
        { icon: "fence", label: "Security", value: facts.security },
        { icon: "bed", label: "Size", value: `${facts.bedrooms ? count(facts.bedrooms, "bedroom") : "No separate bedroom"}, ${facts.bathrooms ? count(facts.bathrooms, "bathroom") : "no bathroom of its own"}` },
        { icon: "car", label: "Parking", value: facts.parking ? "With parking" : "No parking" },
      ]
    : [];

  return (
    <>
      <Top>{place}</Top>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr] xl:grid-cols-[1.8fr_1fr]">
        <div className="flex flex-col gap-4">
          <div className="relative aspect-[3/2] overflow-hidden rounded-[26px] bg-bar xl:min-h-[420px] xl:grow">
            {photo && <Image src={photo} alt={`${home.homeName} from outside`} fill preload sizes="(min-width: 900px) 760px, 100vw" className="object-cover" />}
          </div>
          {owner && <Owner owner={owner} />}
        </div>
        <Card className="flex flex-col gap-3 pb-5">
          <div className="border-b border-line pb-3">
            <h2 className="text-base leading-[22px] text-soft">Where it is</h2>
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
                <Icon name="pin" /> Open the map
              </ButtonLink>
              <ShareButton wide text={`${place}, ${area}\n${mapLink}`} label="Share the place" />
            </>
          )}
        </Card>
      </div>
    </>
  );
}
