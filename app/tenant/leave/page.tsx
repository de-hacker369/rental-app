import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/button";
import { PageTitle } from "@/components/page-title";
import { LeaveForm } from "@/components/stay-forms";
import { getMyHome } from "@/lib/my-home";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { getMyTenancies } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName, fullDate, money } from "@/lib/words";
import { nextMonths } from "../words";

export const metadata: Metadata = { title: "Your last day" };

export default async function Leave() {
  const person = await only("tenant");
  const [tenancies, home, now] = await Promise.all([getMyTenancies(person.id), getMyHome(person.id), today()]);
  const tenancy = tenancies.find(({ movedOutOn }) => !movedOutOn);
  // Before the start day the contract can be cancelled, so there is nothing to leave yet.
  if (!tenancy?.signedOn || tenancy.start > now || !tenancy.details.next) redirect("/tenant");
  const { stay, details, start, rent, monthsPerPayment } = tenancy;
  const place = homePlace(tenancy);
  return (
    <>
      <BackLink href="/tenant" />
      <PageTitle title="When do you want to leave?">{details.paidUntil ? `${place}, paid until ${fullDate(details.paidUntil)}` : details.paid ? `${place}, TZS ${money(details.paid)} paid so far` : place}</PageTitle>
      <LeaveForm
        tenancyId={tenancy.id}
        owner={home?.owner ? firstName(home.owner.name) : "the owner"}
        terms={{ start, rent, monthsPerPayment }}
        paid={details.paid}
        realUntil={details.realUntil}
        stay={{ latest: stay.latest, on: stay.on, paidUntil: stay.paidUntil, again: stay.again }}
        next={nextMonths(tenancy)}
        toConfirm={details.toConfirm}
        today={now}
      />
    </>
  );
}
