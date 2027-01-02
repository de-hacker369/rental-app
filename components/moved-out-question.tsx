import Image from "next/image";
import type { Home } from "@/lib/homes";
import { placeWords } from "@/lib/visits";
import type { Words } from "@/lib/speak";
import { firstName } from "@/lib/words";
import { ButtonLink } from "./button";
import { Card } from "./cards";
import { StillLivingButton } from "./moved-out-forms";
import { keepLastTwoTogether } from "./page-title";

/** The contract and the paid time have both ended. Nothing closes by itself: the owner says what is true. */
export function MovedOutQuestions({ homes, words }: { homes: Home[]; words: Words }) {
  const { t: { movedOutAsk: say }, fullDate } = words;
  const asked = homes.flatMap((home) => home.units.flatMap((unit) => (unit.tenant?.askIfMovedOut === "ended" ? [{ home, unit, tenant: unit.tenant }] : [])));
  if (!asked.length) return null;
  return (
    <>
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
                <h2 className="text-[21px] leading-7 font-semibold wrap-anywhere">{keepLastTwoTogether(say.question(name))}</h2>
                <p className="text-pretty text-base leading-[22px] text-soft wrap-anywhere">{say.ended(placeWords(home.name, unit.name, words), fullDate(tenant.contractEnds))}</p>
              </div>
            </div>
            <div className="grid items-end gap-3 sm:grid-cols-2">
              <StillLivingButton tenancyId={tenant.id} />
              <ButtonLink look="second" href={`/owner/tenants/${tenant.id}/moved-out`}>
                {say.movedOut}
              </ButtonLink>
            </div>
            <p className="text-pretty text-[15px] leading-5 text-soft">{say.ifStill(name)}</p>
          </Card>
        );
      })}
    </>
  );
}
