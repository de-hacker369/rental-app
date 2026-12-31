import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/button";
import { Card } from "@/components/cards";
import { MonthLegend, MonthStrip } from "@/components/month-strip";
import { PageTitle } from "@/components/page-title";
import { PaymentToAnswer } from "@/components/payment-answer";
import { PaymentList } from "@/components/payment-pieces";
import { lateWords, paidUntilWords } from "@/lib/home-words";
import { isId } from "@/lib/payment";
import { homePlace, methodWords } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { getTenancy, isCancelled } from "@/lib/tenancies";
import { today } from "@/lib/today";
import { firstName, fullDate, money, shortMonth } from "@/lib/words";
import { CancelBox } from "../../requests/pieces";

export const metadata: Metadata = { title: "Payments" };

export default async function TenantPayments({ params }: { params: Promise<{ id: string }> }) {
  await only("owner");
  const { id } = await params;
  const tenancy = isId(id) ? await getTenancy(id) : null;
  if (!tenancy) notFound(); // the same answer for a tenant that does not exist and one of another owner
  const { details, payments, movedOutOn } = tenancy;
  const waiting = payments.find(({ status }) => status === "waiting");

  return (
    <>
      <BackLink href={tenancy.homeId ? `/owner/homes/${tenancy.homeId}` : "/owner/rent"} />
      <PageTitle title={`${firstName(tenancy.name)}'s payments`}>{homePlace(tenancy)}</PageTitle>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {waiting && <PaymentToAnswer id={waiting.id} tenant={tenancy.name} amount={waiting.amount} words={methodWords(waiting)} hasPhoto={waiting.hasPhoto} />}
        <Card className="flex flex-col gap-3">
          <div>
            <h2 className={`text-[21px] leading-7 font-semibold ${details.owed ? "text-late" : ""}`}>{details.owed ? `Owes TZS ${money(details.owed)}` : "Nothing owed"}</h2>
            <p className="text-base leading-[22px] text-soft">
              {isCancelled(tenancy) ? "You cancelled this move-in" : [paidUntilWords(details), details.daysLate > 0 && lateWords(details.daysLate), movedOutOn && `moved out on ${fullDate(movedOutOn)}`].filter(Boolean).join(", ")}
            </p>
          </div>
          {!movedOutOn && <MonthStrip months={details.months.map(({ start, status }) => ({ name: shortMonth(start), status }))} />}
          {!movedOutOn && <MonthLegend />}
        </Card>
        {!movedOutOn && tenancy.start >= today() && (
          <Card className="pb-5">
            <CancelBox tenancyId={id} applicationId={null} name={firstName(tenancy.name)} home={homePlace(tenancy)} start={tenancy.start} payment={payments.some(({ status }) => status === "confirmed") ? "confirmed" : waiting ? "waiting" : "none"} />
          </Card>
        )}
        <Card className="pb-1">
          <h2 className="pb-1 text-[19px] leading-[26px] font-semibold">{payments.length ? "All payments" : "No payments yet"}</h2>
          <PaymentList entries={payments} href="/owner/payments" today={today()} receipts={false} />
        </Card>
      </div>
    </>
  );
}
