import Image from "next/image";
import type { Home } from "@/lib/homes";
import { placeWords } from "@/lib/visits";
import { firstName, fullDate } from "@/lib/words";
import { ButtonLink } from "./button";
import { Card } from "./cards";
import { StillLivingButton } from "./moved-out-forms";

/** The contract and the paid time have both ended. Nothing closes by itself: the owner says what is true. */
export function MovedOutQuestions({ homes }: { homes: Home[] }) {
  const asked = homes.flatMap((home) => home.units.flatMap((unit) => (unit.tenant?.askIfMovedOut === "ended" ? [{ home, unit, tenant: unit.tenant }] : [])));
  if (!asked.length) return null;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {asked.map(({ home, unit, tenant }) => {
        const name = firstName(tenant.name);
        const [photo] = home.photos;
        return (
          <Card key={tenant.id} className="flex flex-col gap-4 pb-5">
            <div className="flex items-center gap-3.5">
              {photo && (
                <span className="relative size-[72px] shrink-0 overflow-hidden rounded-[15px] bg-bar">
                  <Image src={photo} alt="" fill sizes="80px" className="object-cover" />
                </span>
              )}
              <div className="min-w-0">
                <h2 className="text-[21px] leading-7 font-semibold wrap-anywhere">{`Has ${name} moved out?`}</h2>
                <p className="text-pretty text-base leading-[22px] text-soft wrap-anywhere">{`The contract for ${placeWords(home.name, unit.name)} ended on ${fullDate(tenant.contractEnds)}.`}</p>
              </div>
            </div>
            <div className="grid items-end gap-3 sm:grid-cols-2">
              <StillLivingButton tenancyId={tenant.id} />
              <ButtonLink look="second" href={`/owner/tenants/${tenant.id}/moved-out`}>
                Moved out
              </ButtonLink>
            </div>
            <p className="text-pretty text-[15px] leading-5 text-soft">{`If ${name} still lives there, the rent and the rules stay the same. We ask again after 30 days.`}</p>
          </Card>
        );
      })}
    </div>
  );
}
