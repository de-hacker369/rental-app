import { notFound, redirect } from "next/navigation";
import { CancelForm } from "@/components/contract-forms";
import { PageTitle } from "@/components/page-title";
import { TopRow } from "@/components/top-row";
import { Hint, two } from "@/components/visit-pieces";
import { getWords } from "@/lib/get-words";
import { isId } from "@/lib/payment";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { canCancel } from "@/lib/signing";
import { getTenancy } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName } from "@/lib/words";

export const generateMetadata = async () => ({ title: (await getWords()).t.cancelMove.page });

export default async function CancelMoveIn({ params }: { params: Promise<{ id: string }> }) {
  await only("owner");
  const { id } = await params;
  const tenancy = isId(id) ? await getTenancy(id) : null;
  if (!tenancy) notFound();
  const signed = tenancy.signedOn !== null;
  const back = tenancy.applicationId ? `/owner/requests/applications/${tenancy.applicationId}` : `/owner/tenants/${id}`;
  const can = canCancel({ signed, start: tenancy.start, statuses: tenancy.payments.map(({ status }) => status) }, await today());
  if (tenancy.movedOutOn || can !== "yes") redirect(can === "yes" ? back : `${back}?not=cancel-${can}`);

  const words = await getWords();
  const { t, fullDate } = words;
  const say = t.cancelMove;
  const name = firstName(tenancy.name);
  const place = homePlace(tenancy, words);
  const day = fullDate(tenancy.start).replaceAll(" ", "\u00a0");
  return (
    <>
      <TopRow href={back} />
      <PageTitle title={say.title(name)}>{t.cancel.from(place, fullDate(tenancy.start))}</PageTitle>
      <div className={two}>
        <CancelForm
          tenancyId={id}
          signed={signed}
          title={say.why}
          hint={t.cancel.canRead(name)}
          label={say.button}
          question={say.sure(name, place)}
        />
        <div className="flex flex-col gap-4 max-sm:order-first">
          {signed ? (
            <>
              <Hint icon="doc">{say.talkFirst(name)}</Hint>
              <Hint icon="calendar">{say.untilDay(day)}</Hint>
            </>
          ) : (
            <Hint icon="doc">{say.notSigned(name)}</Hint>
          )}
        </div>
      </div>
    </>
  );
}
