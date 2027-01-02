import { notFound, redirect } from "next/navigation";
import { ErrorMessage } from "@/components/error-message";
import { MovedOutForm } from "@/components/moved-out-forms";
import { PageTitle } from "@/components/page-title";
import { PaymentToAnswer } from "@/components/payment-answer";
import { TopRow } from "@/components/top-row";
import { Hint, two } from "@/components/visit-pieces";
import { getWords } from "@/lib/get-words";
import { isLostOut, lostOutWords } from "@/lib/moved-out";
import { isId } from "@/lib/payment";
import { homePlace, methodWords, roomWords } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { staysAfter } from "@/lib/staying";
import { getTenancy } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName } from "@/lib/words";

export const generateMetadata = async () => ({ title: (await getWords()).t.movedOutAsk.movedOut });

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ not?: string }> };

export default async function MovedOut({ params, searchParams }: Props) {
  await only("owner");
  const [{ id }, { not }] = await Promise.all([params, searchParams]);
  const tenancy = isId(id) ? await getTenancy(id) : null;
  if (!tenancy) notFound();
  const back = `/owner/tenants/${id}`;
  const now = await today();
  // Already marked, not signed by both, or not moved in yet: the tenant's page says how things are.
  if (tenancy.movedOutOn || !tenancy.signedOn || tenancy.start > now) redirect(back);

  const words = await getWords();
  const { t, fullDate } = words;
  const say = t.outForm;
  const name = firstName(tenancy.name);
  const place = homePlace(tenancy, words);
  const waiting = tenancy.payments.find(({ status }) => status === "waiting");
  if (waiting) {
    return (
      <>
        <TopRow href={back} />
        <PageTitle title={say.firstAnswer(name)}>{place}</PageTitle>
        {isLostOut(not) && <ErrorMessage>{lostOutWords(not, name, place, words)}</ErrorMessage>}
        <div className={two}>
          <PaymentToAnswer stays={staysAfter(tenancy.stay)} id={waiting.id} tenant={tenancy.name} amount={waiting.amount} words={methodWords(waiting, words)} hasPhoto={waiting.hasPhoto} />
          <Hint icon="lock">{say.afterAnswer}</Hint>
        </div>
      </>
    );
  }

  const { realUntil, paid } = tenancy.details;
  const { on } = tenancy.stay;
  // The day that the tenant chose comes first. Without one, every month that is really paid is protected.
  const first = on ?? realUntil ?? tenancy.start;
  if (first > now) {
    const day = fullDate(first);
    return (
      <>
        <TopRow href={back} />
        <PageTitle title={on ? t.stayNews.leaves(name, day) : say.paidUntil(name, day)}>{on ? place : say.untilThen(name)}</PageTitle>
        <div className={two}>
          <Hint icon="lock">{on ? t.talk.markFrom(day, name) : say.from(day)}</Hint>
        </div>
      </>
    );
  }
  return (
    <>
      <TopRow href={back} />
      <PageTitle title={t.stayNews.movedOut(name)}>{place}</PageTitle>
      <MovedOutForm
        tenancyId={id}
        name={name}
        room={roomWords(tenancy, words)}
        terms={{ start: tenancy.start, rent: tenancy.rent, monthsPerPayment: tenancy.monthsPerPayment }}
        paid={paid}
        first={first}
        firstWords={on ? say.fromChosen(fullDate(first), name) : realUntil ? say.fromPaid(fullDate(first)) : say.fromStart(fullDate(first))}
        today={now}
      />
    </>
  );
}
