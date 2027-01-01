import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { methods, type Method } from "@/lib/payment";
import { only } from "@/lib/person";
import { getMyTenancies } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { money } from "@/lib/words";
import { PayForm } from "./pay-form";

export const metadata: Metadata = { title: "Record your payment" };

export default async function Pay({ searchParams }: { searchParams: Promise<{ again?: string }> }) {
  const person = await only("tenant");
  const { again } = await searchParams;
  const tenancy = (await getMyTenancies(person.id)).find(({ movedOutOn }) => !movedOutOn);
  if (!tenancy?.signedOn || !tenancy.details.next) redirect("/tenant");

  const old = tenancy.payments.find(({ id, status }) => id === again && status === "not received");
  return (
    <PayForm
      tenancyId={tenancy.id}
      terms={{ start: tenancy.start, rent: tenancy.rent, monthsPerPayment: tenancy.monthsPerPayment }}
      need={{ amount: tenancy.details.next.amount, dueOn: tenancy.details.next.dueOn, owed: tenancy.details.owed > 0, leaves: tenancy.stay.on !== null && !tenancy.stay.over }}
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
