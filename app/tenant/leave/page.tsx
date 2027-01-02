import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { LeaveForm } from "@/components/stay-forms";
import { TopRow } from "@/components/top-row";
import { getWords } from "@/lib/get-words";
import { getMyHome } from "@/lib/my-home";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { getMyTenancies } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName, money } from "@/lib/words";
import { nextMonths } from "../words";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.leave.page };
}

export default async function Leave() {
  const words = await getWords();
  const { t, fullDate } = words;
  const { leave: say } = t;
  const person = await only("tenant");
  const [tenancies, home, now] = await Promise.all([getMyTenancies(person.id), getMyHome(person.id), today()]);
  const tenancy = tenancies.find(({ movedOutOn }) => !movedOutOn);
  // Before the start day the contract can be cancelled, so there is nothing to leave yet.
  if (!tenancy?.signedOn || tenancy.start > now || !tenancy.details.next) redirect("/tenant");
  const { stay, details, start, rent, monthsPerPayment } = tenancy;
  const place = homePlace(tenancy, words);
  return (
    <>
      <TopRow href="/tenant" />
      <PageTitle title={say.title}>{details.paidUntil ? say.paidUntil(place, fullDate(details.paidUntil)) : details.paid ? say.soFar(place, `TZS ${money(details.paid)}`) : place}</PageTitle>
      <LeaveForm
        tenancyId={tenancy.id}
        owner={home?.owner ? firstName(home.owner.name) : t.pay.theOwner}
        terms={{ start, rent, monthsPerPayment }}
        paid={details.paid}
        realUntil={details.realUntil}
        stay={{ latest: stay.latest, on: stay.on, paidUntil: stay.paidUntil, again: stay.again }}
        next={nextMonths(tenancy, words)}
        toConfirm={details.toConfirm}
        today={now}
      />
    </>
  );
}
