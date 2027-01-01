import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getWords } from "@/lib/get-words";
import { methods, type Method } from "@/lib/payment";
import { getMyHome } from "@/lib/my-home";
import { only } from "@/lib/person";
import { getMyTenancies } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName, money } from "@/lib/words";
import { PayForm } from "./pay-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.pay.page };
}

export default async function Pay({ searchParams }: { searchParams: Promise<{ again?: string }> }) {
  const person = await only("tenant");
  const { t } = await getWords();
  const { again } = await searchParams;
  const [tenancies, home] = await Promise.all([getMyTenancies(person.id), getMyHome(person.id)]);
  const tenancy = tenancies.find(({ movedOutOn }) => !movedOutOn);
  if (!tenancy?.signedOn || !tenancy.details.next) redirect("/tenant");

  const old = tenancy.payments.find(({ id, status }) => id === again && status === "not received");
  return (
    <PayForm
      tenancyId={tenancy.id}
      terms={{ start: tenancy.start, rent: tenancy.rent, monthsPerPayment: tenancy.monthsPerPayment }}
      need={{ amount: tenancy.details.next.amount, dueOn: tenancy.details.next.dueOn, owed: tenancy.details.owed > 0, leaves: tenancy.stay.on !== null && !tenancy.stay.over }}
      leaving={tenancy.stay.on}
      owner={home?.owner ? firstName(home.owner.name) : t.pay.theOwner}
      paid={tenancy.details.paid}
      today={await today()}
      waiting={tenancy.payments.some(({ status }) => status === "waiting")}
      used={tenancy.payments.map(({ id }) => id)}
      again={old?.id ?? ""}
      first={{
        amount: money(old?.amount ?? tenancy.details.next.amount),
        method: methods.find((method) => method === old?.method) ?? ("M-Pesa" satisfies Method),
        reference: old?.reference ?? "",
        paidOn: old?.paidOn ?? await today(),
      }}
    />
  );
}
