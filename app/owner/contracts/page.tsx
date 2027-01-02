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
import { getWords } from "@/lib/get-words";
import { homePlace } from "@/lib/payment-words";
import { only } from "@/lib/person";
import { isLost, lostWords, signWords } from "@/lib/signing";
import type { Words } from "@/lib/speak";
import { today } from "@/lib/today";
import { firstName } from "@/lib/words";

export const generateMetadata = async () => ({ title: (await getWords()).t.papers.page });

/** One line in a list: who, which home, and the day. */
function Line({ contract, label, day, words }: { contract: Contract; label?: string; day?: string; words: Words }) {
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
            <span className="block text-pretty text-[15px] leading-5 text-soft">{waits ? `${homePlace(contract, words)}. ${signWords(state, contract.tenant, words)}` : homePlace(contract, words)}</span>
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

/** A contract that ends within 60 days, or has ended while the tenant still lives there. */
function EndsSoon({ contract, now, words }: { contract: Contract; now: string; words: Words }) {
  return (
    <Link href={`/owner/contracts/${contract.id}`} className="press flex items-center gap-4 rounded-[22px] bg-card p-3.5">
      <span className="relative size-[84px] shrink-0 overflow-hidden rounded-[15px] bg-bar">{contract.photo && <Image src={contract.photo} alt="" fill sizes="100px" className="object-cover" />}</span>
      <span className="min-w-0">
        <span className="block text-[17px] leading-[23px] font-semibold text-accent">{endWords(contract.end, now, words)}</span>
        <span className="block text-[19px] leading-[26px] font-semibold wrap-anywhere">{`${firstName(contract.tenant)}, ${homePlace(contract, words)}`}</span>
        <span className="block text-[15px] leading-5 text-soft">{words.t.papers.on(words.fullDate(contract.end))}</span>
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
  const words = await getWords();
  const { t, shortYear } = words;
  const say = t.papers;
  const { waiting, soon, signed, old } = sortContracts(contracts, now);

  const oldOnes = old.length > 0 && (
    <Fold words={say.old(old.length)} className="-mx-1 pb-2">
      <ul className="divide-y divide-line">
        {old.map((contract) => (
          <Line key={contract.id} words={words} contract={contract} label={contract.cancelledOn ? say.cancelled : say.movedOut} day={shortYear(contract.cancelledOn ?? contract.movedOutOn!)} />
        ))}
      </ul>
    </Fold>
  );
  const nothing = contracts.length === 0;
  return (
    <>
      <PageTitle top title={say.title}>{listWords(soon.length + signed.length, waiting.length, words)}</PageTitle>
      {isLost(not) && <ErrorMessage>{lostWords(not, "owner", say.theTenant, words)}</ErrorMessage>}
      {nothing && (
        <Message icon="doc" title={say.none}>
          <p className="max-w-[320px] pb-1 text-balance text-[17px] leading-[23px] text-soft">{say.noneWords}</p>
        </Message>
      )}
      <div className={two}>
        {(signed.length > 0 || old.length > 0) && (
          <Card className="pb-2">
            <h2 className={`pb-2 ${heading}`}>{signed.length ? t.contract.signedByBoth : t.contract.old}</h2>
            {signed.length > 0 && (
              <ul className={list}>
                {signed.map((contract) => (
                  <Line key={contract.id} words={words} contract={contract} label={say.ends} day={shortYear(contract.end)} />
                ))}
              </ul>
            )}
            {oldOnes}
          </Card>
        )}
        <div className="flex flex-col gap-4 empty:hidden max-sm:order-first">
          {waiting.length > 0 && (
            <Card className="pb-2">
              <h2 className={`pb-2 ${heading}`}>{t.boxes.signing}</h2>
              <ul className={list}>
                {waiting.map((contract) => (
                  <Line key={contract.id} words={words} contract={contract} />
                ))}
              </ul>
            </Card>
          )}
          {soon.map((contract) => (
            <EndsSoon key={contract.id} contract={contract} now={now} words={words} />
          ))}
        </div>
      </div>
    </>
  );
}
