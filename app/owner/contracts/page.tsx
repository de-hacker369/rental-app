import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/cards";
import { ErrorMessage } from "@/components/error-message";
import { Fold } from "@/components/fold";
import { Icon } from "@/components/icons";
import { LetterCircle } from "@/components/letter-circle";
import { PageTitle } from "@/components/page-title";
import { heading, Message, two } from "@/components/visit-pieces";
import { endWords, listWords, sortContracts } from "@/lib/contract-words";
import { getContracts, type Contract } from "@/lib/contracts";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { isLost, lostWords, signWords } from "@/lib/signing";
import { today } from "@/lib/today";
import { firstName, fullDate } from "@/lib/words";

export const metadata: Metadata = { title: "Contracts" };

/** One line in a list: who, which home, and the day. */
function Line({ contract, label, day }: { contract: Contract; label?: string; day?: string }) {
  const { state, applicationId, cancelledOn, movedOutOn } = contract;
  const waits = state !== "signed" && !cancelledOn && !movedOutOn;
  // To sign, the contract itself. When the other side is next, the page with the message to send.
  const href = waits && state !== "owner" && applicationId ? `/owner/requests/applications/${applicationId}` : `/owner/contracts/${contract.id}`;
  return (
    <li>
      <Link href={href} className="press flex items-center justify-between gap-4 py-3.5">
        <span className="flex min-w-0 items-center gap-3.5">
          <LetterCircle name={contract.tenant} />
          <span className="min-w-0">
            <span className="block text-[17px] leading-[23px] font-semibold wrap-anywhere">{contract.tenant}</span>
            <span className="block text-pretty text-[15px] leading-5 text-soft">{waits ? `${homePlace(contract)}. ${signWords(state, contract.tenant)}` : homePlace(contract)}</span>
          </span>
        </span>
        {day ? (
          <span className="shrink-0 text-right">
            <span className="block text-[15px] leading-5 text-soft">{label}</span>
            <span className="block text-[17px] leading-[23px] font-semibold">{day}</span>
          </span>
        ) : (
          <span className="shrink-0 text-accent">
            <Icon name="next" />
          </span>
        )}
      </Link>
    </li>
  );
}

/** 30 Nov 2027 */
const shortDay = (day: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(day)).replace("Sept", "Sep");

/** A contract that ends within 60 days, or has ended while the tenant still lives there. */
function EndsSoon({ contract, now }: { contract: Contract; now: string }) {
  return (
    <Link href={`/owner/contracts/${contract.id}`} className="press flex items-center gap-4 rounded-[22px] bg-card p-3.5">
      <span className="relative size-[84px] shrink-0 overflow-hidden rounded-[15px] bg-bar">{contract.photo && <Image src={contract.photo} alt="" fill sizes="100px" className="object-cover" />}</span>
      <span className="min-w-0">
        <span className="block text-[17px] leading-[23px] font-semibold text-accent">{endWords(contract.end, now)}</span>
        <span className="block text-[19px] leading-[26px] font-semibold wrap-anywhere">{`${firstName(contract.tenant)}, ${homePlace(contract)}`}</span>
        <span className="block text-[15px] leading-5 text-soft">On {fullDate(contract.end)}</span>
      </span>
    </Link>
  );
}

const list = "divide-y divide-line border-t border-line";

export default async function Contracts({ searchParams }: { searchParams: Promise<{ not?: string }> }) {
  await only("owner");
  const { not } = await searchParams;
  // Older versions are on the page of the newest one.
  const contracts = (await getContracts()).filter(({ newest }) => newest);
  const now = await today();
  const { waiting, soon, signed, old } = sortContracts(contracts, now);

  const oldOnes = old.length > 0 && (
    <Fold words={old.length === 1 ? "1 old contract" : `${old.length} old contracts`} className="-mx-1 pb-2">
      <ul className="divide-y divide-line">
        {old.map((contract) => (
          <Line key={contract.id} contract={contract} label={contract.cancelledOn ? "Cancelled" : "Moved out"} day={shortDay(contract.cancelledOn ?? contract.movedOutOn!)} />
        ))}
      </ul>
    </Fold>
  );
  const nothing = contracts.length === 0;
  return (
    <>
      <PageTitle top title="Your contracts">{listWords(soon.length + signed.length, waiting.length)}</PageTitle>
      {isLost(not) && <ErrorMessage>{lostWords(not, "owner", "The tenant")}</ErrorMessage>}
      {nothing && (
        <Message icon="doc" title="No contracts yet">
          <p className="max-w-[320px] pb-1 text-balance text-[17px] leading-[23px] text-soft">You find the contract of each tenant here.</p>
        </Message>
      )}
      <div className={two}>
        {(signed.length > 0 || old.length > 0) && (
          <Card className="pb-2">
            <h2 className={`pb-2 ${heading}`}>{signed.length ? "Signed by both" : "Old contracts"}</h2>
            {signed.length > 0 && (
              <ul className={list}>
                {signed.map((contract) => (
                  <Line key={contract.id} contract={contract} label="Ends" day={shortDay(contract.end)} />
                ))}
              </ul>
            )}
            {oldOnes}
          </Card>
        )}
        <div className="flex flex-col gap-4 empty:hidden max-sm:order-first">
          {waiting.length > 0 && (
            <Card className="pb-2">
              <h2 className={`pb-2 ${heading}`}>Waiting for a signature</h2>
              <ul className={list}>
                {waiting.map((contract) => (
                  <Line key={contract.id} contract={contract} />
                ))}
              </ul>
            </Card>
          )}
          {soon.map((contract) => (
            <EndsSoon key={contract.id} contract={contract} now={now} />
          ))}
        </div>
      </div>
    </>
  );
}
