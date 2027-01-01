import type { ReactNode } from "react";
import Link from "next/link";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { Icon } from "@/components/icons";
import { MyTop } from "@/components/my-top";
import { SavedNote } from "@/components/saved-note";
import { Steps, type Step } from "@/components/steps";
import { heading, Hint, Message, Rows, two } from "@/components/visit-pieces";
import type { MySigning } from "@/lib/my-contract";
import type { MyHome } from "@/lib/my-home";
import { homePlace } from "@/lib/payment-words";
import { whatsAppLink } from "@/lib/phone";
import { coverage, onePayment } from "@/lib/rent";
import { isLost, lostWords } from "@/lib/signing";
import type { TenancyView } from "@/lib/tenancies";
import { count, firstName, fullDate, money } from "@/lib/words";

export function AskOwner({ owner }: { owner: MyHome["owner"] }) {
  if (!owner?.phone) return null;
  return (
    <ButtonLink look="second" href={whatsAppLink(owner.phone)} target="_blank" rel="noopener noreferrer" className="[&>svg]:-mt-1">
      <Icon name="chat" /> Ask {firstName(owner.name)} on WhatsApp
    </ButtonLink>
  );
}

/** Before signing it is one quiet line, because most people want the home. */
export const NoThanks = () => (
  <Link href="/tenant/cancel" className="press mx-auto flex min-h-11 w-fit items-center px-2 pt-1 text-[17px] font-semibold text-accent">
    I do not want this home
  </Link>
);

type BeforeProps = { name: string; tenancy: TenancyView; home: MyHome | null; signing: MySigning; now?: string; not?: string; children?: ReactNode };

/** My rent, until the first payment: who signs next, then the first payment, then the move-in day. */
export function Before({ name, tenancy, home, signing, now, not, children }: BeforeProps) {
  const { state, contract, comparedWith } = signing;
  const owner = home?.owner ? firstName(home.owner.name) : "The owner";
  const { start, rent, monthsPerPayment: months } = tenancy;
  const first = onePayment({ rent, monthsPerPayment: months });
  const paidTo = coverage({ start, rent, monthsPerPayment: months }, 0, first).paidUntil;
  const place = homePlace(tenancy);
  const pay = `Pay TZS ${money(first)}`;
  const move: Step = { look: "next", title: `Move in on ${fullDate(start)}`, words: place };
  const signed = state === "signed";

  const steps: Record<"waits" | "sign" | "signed", Step[]> = {
    waits: [
      { look: "now", title: `${owner} signs the contract`, words: "After that you can read it here" },
      { look: "next", title: "You read and sign it", words: "It is in Swahili. You can read it in English too." },
      { look: "next", title: pay, words: "This opens after both of you signed" },
      move,
    ],
    sign: [
      { look: "done", title: tenancy.version > 1 ? `${owner} signed a new contract` : `${owner} signed the contract`, words: contract?.ownerSigned ? fullDate(contract.ownerSigned) : "" },
      { look: "now", title: "Read and sign it", words: comparedWith ? "First you see what is different." : "It is in Swahili. You can read it in English too." },
      { look: "next", title: pay, words: "This opens after you sign" },
      move,
    ],
    signed: [
      { look: "done", title: "Both of you signed the contract", words: tenancy.signedOn ? fullDate(tenancy.signedOn) : "" },
      { look: "now", title: pay, words: paidTo ? `For the rent until ${fullDate(paidTo)}` : "Your first rent" },
      move,
    ],
  };
  const facts = (
    <Rows
      rows={[
        ["Start day", fullDate(start)],
        ["Rent a month", `TZS ${money(rent)}`],
        ["You pay", `Every ${count(months, "month")}`],
      ]}
    />
  );
  const old = signing.older[0];

  return (
    <>
      <MyTop title={`Welcome, ${name}`} place={place} area={home?.area ?? null} photo={tenancy.photo} />
      {isLost(not) && <ErrorMessage>{lostWords(not, "tenant", owner)}</ErrorMessage>}
      {now === "sign" && signed && <SavedNote>You signed. Now you can pay the first rent.</SavedNote>}
      {state === "changing" || state === "late" ? (
        <div className={two}>
          <Message icon={state === "late" ? "calendar" : "doc"} title={state === "late" ? "The start day has passed" : `${owner} is changing the contract`}>
            <p className="max-w-[340px] text-pretty text-[17px] leading-[23px] text-soft">
              {state === "late" ? `This contract cannot be signed any more. ${owner} can make a new one with a later start day.` : `You can read and sign the new one here, as soon as ${owner} has signed it. The old one cannot be signed any more.`}
            </p>
            <AskOwner owner={home?.owner ?? null} />
          </Message>
          <div className="flex flex-col gap-4">
            <Hint icon="rent">You owe nothing until both of you signed.</Hint>
            {state === "changing" && old && (
              <ButtonLink look="second" href={`/tenant/contract/${old.id}`}>
                Read the old one
              </ButtonLink>
            )}
            <NoThanks />
          </div>
        </div>
      ) : (
        <div className={two}>
          <Steps title="Before you move in" steps={steps[state]}>
            {state === "waits" ? <AskOwner owner={home?.owner ?? null} /> : <ButtonLink href={signed ? "/tenant/pay" : `/tenant/contract/${contract?.id}`}>{signed ? "Add a payment" : "Read and sign"}</ButtonLink>}
          </Steps>
          <div className="flex flex-col gap-4">
            <Card className={signed ? "flex flex-col gap-3 pb-5" : "pb-2"}>
              <h2 className={heading}>{signed ? "Your contract" : "Your new home"}</h2>
              <div className={signed ? "-my-3" : ""}>{facts}</div>
              {signed && (
                <ButtonLink look="second" href="/tenant/contract">
                  See my contract
                </ButtonLink>
              )}
            </Card>
            {!signed && (
              <>
                <Hint icon="rent">You owe nothing until both of you signed.</Hint>
                <NoThanks />
              </>
            )}
          </div>
        </div>
      )}
      {children}
    </>
  );
}
