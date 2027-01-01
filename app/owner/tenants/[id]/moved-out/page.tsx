import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { ErrorMessage } from "@/components/error-message";
import { MovedOutForm } from "@/components/moved-out-forms";
import { PageTitle } from "@/components/page-title";
import { PaymentToAnswer } from "@/components/payment-answer";
import { Hint, two } from "@/components/visit-pieces";
import { isLostOut, lostOutWords } from "@/lib/moved-out";
import { isId } from "@/lib/payment";
import { homePlace, methodWords, roomWords } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { staysAfter } from "@/lib/staying";
import { getTenancy } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName, fullDate } from "@/lib/words";

export const metadata: Metadata = { title: "Moved out" };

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

  const name = firstName(tenancy.name);
  const place = homePlace(tenancy);
  const waiting = tenancy.payments.find(({ status }) => status === "waiting");
  if (waiting) {
    return (
      <>
        <BackLink href={back} />
        <PageTitle title={`First answer ${name}'s payment`}>{place}</PageTitle>
        {isLostOut(not) && <ErrorMessage>{lostOutWords(not, name, place)}</ErrorMessage>}
        <div className={two}>
          <PaymentToAnswer stays={staysAfter(tenancy.stay)} id={waiting.id} tenant={tenancy.name} amount={waiting.amount} words={methodWords(waiting)} hasPhoto={waiting.hasPhoto} />
          <Hint icon="lock">After your answer you see from which day you can mark &quot;Moved out&quot;.</Hint>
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
        <BackLink href={back} />
        <PageTitle title={on ? `${name} leaves on ${day}` : `${name} has paid until ${day}`}>{on ? place : `So this home is ${name}'s until then`}</PageTitle>
        <div className={two}>
          <Hint icon="lock">{`You can mark "Moved out" from ${day}.${on ? ` If ${name} leaves sooner, ${name} changes the day in the app.` : ""}`}</Hint>
        </div>
      </>
    );
  }
  return (
    <>
      <BackLink href={back} />
      <PageTitle title={`${name} moved out`}>{place}</PageTitle>
      <MovedOutForm
        tenancyId={id}
        name={name}
        room={roomWords(tenancy)}
        terms={{ start: tenancy.start, rent: tenancy.rent, monthsPerPayment: tenancy.monthsPerPayment }}
        paid={paid}
        first={first}
        firstWords={on ? `From ${fullDate(first)}, the last day that ${name} chose` : realUntil ? `From ${fullDate(first)}, because the rent is paid until then` : `From ${fullDate(first)}, the first day of the contract`}
        today={now}
      />
    </>
  );
}
