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
import { getWords } from "@/lib/get-words";
import type { MySigning } from "@/lib/my-contract";
import type { MyHome } from "@/lib/my-home";
import { homePlace } from "@/lib/payment-words";
import { whatsAppLink } from "@/lib/phone";
import { coverage, onePayment } from "@/lib/rent";
import { isLost, lostWords } from "@/lib/signing";
import type { TenancyView } from "@/lib/tenancies";
import { firstName, money } from "@/lib/words";

export async function AskOwner({ owner }: { owner: MyHome["owner"] }) {
  const { t } = await getWords();
  if (!owner?.phone) return null;
  return (
    <ButtonLink look="second" href={whatsAppLink(owner.phone)} target="_blank" rel="noopener noreferrer" className="[&>svg]:-mt-1">
      <Icon name="chat" /> {t.myRent.askOnWhatsApp(firstName(owner.name))}
    </ButtonLink>
  );
}

/** Before signing it is one quiet line, because most people want the home. */
export async function NoThanks() {
  const { t } = await getWords();
  return (
    <Link href="/tenant/cancel" className="press mx-auto flex min-h-11 w-fit items-center px-2 pt-1 text-[17px] font-semibold text-accent">
      {t.before.notWanted}
    </Link>
  );
}

type BeforeProps = { name: string; tenancy: TenancyView; home: MyHome | null; signing: MySigning; now?: string; not?: string; children?: ReactNode };

/** My rent, until the first payment: who signs next, then the first payment, then the move-in day. */
export async function Before({ name, tenancy, home, signing, now, not, children }: BeforeProps) {
  const words = await getWords();
  const { t, fullDate } = words;
  const { before: say } = t;
  const { state, contract, comparedWith } = signing;
  const owner = home?.owner ? firstName(home.owner.name) : t.myRent.theOwner;
  const { start, rent, monthsPerPayment: months } = tenancy;
  const first = onePayment({ rent, monthsPerPayment: months });
  const paidTo = coverage({ start, rent, monthsPerPayment: months }, 0, first).paidUntil;
  const place = homePlace(tenancy, words);
  const pay = say.pay(money(first));
  const move: Step = { look: "next", title: say.move(fullDate(start)), words: place };
  const signed = state === "signed";

  const steps: Record<"waits" | "sign" | "signed", Step[]> = {
    waits: [
      { look: "now", title: say.ownerSigns(owner), words: say.afterThat },
      { look: "next", title: say.youSign, words: say.inSwahili },
      { look: "next", title: pay, words: say.afterBoth },
      move,
    ],
    sign: [
      { look: "done", title: tenancy.version > 1 ? say.signedNew(owner) : say.signed(owner), words: contract?.ownerSigned ? fullDate(contract.ownerSigned) : "" },
      { look: "now", title: say.readAndSign, words: comparedWith ? say.firstDifferent : say.inSwahili },
      { look: "next", title: pay, words: say.afterYou },
      move,
    ],
    signed: [
      { look: "done", title: say.bothSigned, words: tenancy.signedOn ? fullDate(tenancy.signedOn) : "" },
      { look: "now", title: pay, words: paidTo ? say.rentUntil(fullDate(paidTo)) : say.firstRent },
      move,
    ],
  };
  const facts = (
    <Rows
      rows={[
        [say.startDay, fullDate(start)],
        [say.rentAMonth, `TZS ${money(rent)}`],
        [say.youPay, say.every(months)],
      ]}
    />
  );
  const old = signing.older[0];

  return (
    <>
      <MyTop title={say.title(name)} place={place} area={home?.area ?? null} photo={tenancy.photo} />
      {isLost(not) && <ErrorMessage>{lostWords(not, "tenant", owner, words)}</ErrorMessage>}
      {now === "sign" && signed && <SavedNote>{say.youSigned}</SavedNote>}
      {state === "changing" || state === "late" ? (
        <div className={two}>
          <Message icon={state === "late" ? "calendar" : "doc"} title={state === "late" ? say.lateTitle : say.changingTitle(owner)}>
            <p className="max-w-[340px] text-pretty text-[17px] leading-[23px] text-soft">
              {state === "late" ? say.late(owner) : say.changing(owner)}
            </p>
            <AskOwner owner={home?.owner ?? null} />
          </Message>
          <div className="flex flex-col gap-4">
            <Hint icon="rent">{say.oweNothing}</Hint>
            {state === "changing" && old && (
              <ButtonLink look="second" href={`/tenant/contract/${old.id}`}>
                {say.readOld}
              </ButtonLink>
            )}
            <NoThanks />
          </div>
        </div>
      ) : (
        <div className={two}>
          <Steps title={say.steps} steps={steps[state]}>
            {state === "waits" ? <AskOwner owner={home?.owner ?? null} /> : <ButtonLink href={signed ? "/tenant/pay" : `/tenant/contract/${contract?.id}`}>{signed ? t.myRent.add : say.button}</ButtonLink>}
          </Steps>
          <div className="flex flex-col gap-4">
            <Card className={signed ? "flex flex-col gap-3 pb-5" : "pb-2"}>
              <h2 className={heading}>{signed ? t.myRent.contract : say.newHome}</h2>
              <div className={signed ? "-my-3" : ""}>{facts}</div>
              {signed && (
                <ButtonLink look="second" href="/tenant/contract">
                  {t.myRent.seeContract}
                </ButtonLink>
              )}
            </Card>
            {!signed && (
              <>
                <Hint icon="rent">{say.oweNothing}</Hint>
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
