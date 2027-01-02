import { notFound, redirect } from "next/navigation";
import { ChangeForm } from "@/components/contract-forms";
import { PageTitle } from "@/components/page-title";
import { Hint, Rows, two } from "@/components/visit-pieces";
import { Card } from "@/components/cards";
import { TopRow } from "@/components/top-row";
import { getContract } from "@/lib/contracts";
import { getWords } from "@/lib/get-words";
import { isId } from "@/lib/payment";
import { only } from "@/lib/person";
import { today } from "@/lib/today";
import { firstName, money } from "@/lib/words";

export const generateMetadata = async () => ({ title: (await getWords()).t.changePaper.page });

/** Until the tenant signs. After the start day it is the only way to go on. */
export default async function ChangeContract({ params }: { params: Promise<{ id: string }> }) {
  await only("owner");
  const { id } = await params;
  const contract = isId(id) ? await getContract(id) : null;
  if (!contract) notFound();
  if (!contract.newest || contract.state === "signed" || contract.movedOutOn) redirect(`/owner/contracts/${id}`);

  const { t, fullDate } = await getWords();
  const say = t.changePaper;
  const name = firstName(contract.tenant);
  const late = contract.state === "late";
  const first = [await today(), contract.freeFrom ?? ""].sort().at(-1)!;
  return (
    <>
      <TopRow href={contract.applicationId ? `/owner/requests/applications/${contract.applicationId}` : `/owner/contracts/${id}`} />
      <PageTitle title={late ? say.titleLate(name) : say.title(name)}>{late ? say.late : say.notSigned(name)}</PageTitle>
      <div className={two}>
        <ChangeForm contractId={id} first={first} start={{ start: late ? "" : contract.start, rent: money(contract.rent), months: String(contract.monthsPerPayment) }} />
        <div className="flex flex-col gap-4 max-sm:order-first">
          <Hint icon="doc">{say.about(name)}</Hint>
          <div className="max-sm:hidden">
            <Card>
              <h2 className="pb-1 text-[19px] leading-[26px] font-semibold">{say.now}</h2>
              <Rows
                rows={[
                  [say.start, fullDate(contract.start)],
                  [t.oneAsk.rent, `TZS ${money(contract.rent)}`],
                  [t.oneAsk.firstPayment(contract.monthsPerPayment), `TZS ${money(contract.rent * contract.monthsPerPayment)}`],
                ]}
              />
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
