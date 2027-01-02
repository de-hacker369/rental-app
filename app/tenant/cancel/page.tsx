import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card } from "@/components/cards";
import { CancelForm } from "@/components/contract-forms";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { heading, Hint, two } from "@/components/visit-pieces";
import { getWords } from "@/lib/get-words";
import { getMyHome } from "@/lib/my-home";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { canCancel } from "@/lib/signing";
import { getMyTenancies } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName } from "@/lib/words";
import { AskOwner } from "../before";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.cancel.page };
}

/** Before signing: "I do not want this home". After both have signed: cancelling the contract, until and on the start day. */
export default async function CancelMyContract() {
  const words = await getWords();
  const { t, fullDate } = words;
  const { cancel: say } = t;
  const person = await only("tenant");
  const [tenancies, home] = await Promise.all([getMyTenancies(person.id), getMyHome(person.id)]);
  const tenancy = tenancies.find(({ movedOutOn }) => !movedOutOn);
  if (!tenancy) redirect("/tenant");
  const signed = tenancy.signedOn !== null;
  const can = canCancel({ signed, start: tenancy.start, statuses: tenancy.payments.map(({ status }) => status) }, await today());
  if (can !== "yes") redirect(`/tenant?not=cancel-${can}`);

  const owner = home?.owner ? firstName(home.owner.name) : t.myRent.theOwner;
  const place = homePlace(tenancy, words);
  const day = fullDate(tenancy.start).replaceAll(" ", "\u00a0");
  return (
    <>
      <TopRow href={signed ? "/tenant/contract" : "/tenant"} />
      <PageTitle title={signed ? say.title : say.notWanted}>{signed ? say.from(place, fullDate(tenancy.start)) : place}</PageTitle>
      <div className={two}>
        <CancelForm
          tenancyId={tenancy.id}
          signed={signed}
          title={signed ? say.why : say.whyNot}
          hint={say.canRead(owner)}
          label={signed ? say.button : say.notWantedButton}
          question={signed ? say.sure(place) : say.sureNotSigned(place)}
        />
        <div className="flex flex-col gap-4 max-sm:order-first">
          {signed && <Hint icon="calendar">{say.lastDay(day, owner)}</Hint>}
          <Card className="flex flex-col gap-3 pb-5">
            <h2 className={heading}>{say.talk(owner)}</h2>
            <p className="text-pretty text-[15px] leading-5 text-soft">{signed ? say.canHelp(owner) : say.canChange(owner)}</p>
            <AskOwner owner={home?.owner ?? null} />
          </Card>
        </div>
      </div>
    </>
  );
}
