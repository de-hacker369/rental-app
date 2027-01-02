"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { appName } from "@/lib/app-name";
import { swahiliDate, swahiliFacts, type Rule } from "@/lib/contract-words";
import type { Contract } from "@/lib/contracts";
import { firstName } from "@/lib/words";
import { useWords } from "./language";
import { Card, Paper } from "./cards";
import { Fold } from "./fold";
import { Icon } from "./icons";
import { PrintButton } from "./print-button";
import { heading, Hint, two } from "./visit-pieces";

function Signed({ name, on }: { name: string; on: string | null }) {
  return (
    <div className={`rounded-[15px] px-3.5 pt-3 pb-2 ${on ? "bg-page" : "border-[1.5px] border-dashed border-field"}`}>
      <p className={`text-base leading-[22px] font-semibold wrap-anywhere ${on ? "text-accent" : ""}`}>{on ? `${name} amesaini` : `${name} bado hajasaini`}</p>
      {on && <p className="text-[15px] leading-5 text-soft">{swahiliDate(on)}</p>}
    </div>
  );
}

const Numbered = ({ rules, side, className = "" }: { rules: Rule[]; side: 0 | 1; className?: string }) => (
  <ol lang={side ? "en" : "sw"} className={`flex flex-col gap-2 ${className}`}>
    {rules.map((rule, i) => (
      <li key={i} className="flex gap-3">
        <span className="w-4 shrink-0 text-right text-soft">{i + 1}</span>
        <span className="text-pretty">{rule[side]}</span>
      </li>
    ))}
  </ol>
);

/** A paper that does not count any more says so itself, also when it is printed. */
function stampOf({ cancelledOn, newest }: Contract) {
  // An older version was changed before anything was cancelled.
  if (!newest) return "Mkataba huu umebadilishwa, hautumiki tena";
  return cancelledOn && `Mkataba umefutwa, ${swahiliDate(cancelledOn)}`;
}

/** The contract itself, in Swahili. It stays white in the dark theme, and it is the only thing on the printed page. */
function ContractPaper({ contract }: { contract: Contract }) {
  const stamp = stampOf(contract);
  return (
    <article lang="sw" className="min-w-0 max-sm:order-2">
      <Paper className="print-page pb-5! lg:px-7 lg:pt-6 lg:pb-7!">
        {stamp && <p className="mb-3 rounded-[13px] border-[1.5px] border-field px-3 pt-2.5 pb-1.5 text-center text-balance text-[17px] leading-[23px] font-semibold">{stamp}</p>}
        <h2 className="font-title text-[21px] leading-[27px] font-bold lg:text-[26px] lg:leading-[34px]">{"Mkataba wa\u00a0Upangishaji"}</h2>
        <p className="pt-1 pb-3 text-base leading-[22px] font-medium text-soft">Mfano wa mkataba, haujakaguliwa kisheria</p>
        <dl className="flex flex-col gap-2.5 border-y border-line py-3.5 text-[17px] leading-[23px]">
          {swahiliFacts(contract).map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="shrink-0 text-soft">{label}</dt>
              <dd className="text-right font-semibold wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
        {contract.rules.length > 0 && (
          <>
            <h3 className="pt-3.5 pb-2 text-[17px] leading-[23px] font-semibold">Masharti</h3>
            <Numbered rules={contract.rules} side={0} className="text-[17px] leading-[23px]" />
          </>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-line pt-4">
          <Signed name={firstName(contract.owner)} on={contract.ownerSigned} />
          <Signed name={firstName(contract.tenant)} on={contract.tenantSigned} />
        </div>
        <p className="hidden pt-6 text-base leading-[22px] text-soft print:block">{appName}</p>
      </Paper>
    </article>
  );
}

/** The same rules in English. On a phone they open with a tap. */
function English({ rules }: { rules: Rule[] }) {
  const { contract: say } = useWords().t;
  const text = (
    <>
      <Numbered rules={rules} side={1} className="text-base leading-[22px]" />
      <p className="pt-3 text-pretty text-[15px] leading-5 text-soft">{say.onlySwahili}</p>
    </>
  );
  return (
    <>
      <Card className="pb-5 max-sm:hidden print:hidden">
        <h2 className={`pb-3 ${heading}`}>{say.inEnglish}</h2>
        {text}
      </Card>
      <Card className="pb-5 print:hidden max-sm:order-4 sm:hidden">
        <Fold words={say.readEnglish}>
          <div className="pt-2">{text}</div>
        </Fold>
      </Card>
    </>
  );
}

/** The older versions, or the newest one. Both sides can always read them. */
export function Versions({ title, contracts, path }: { title: string; contracts: Contract[]; path: string }) {
  const { t, fullDate } = useWords();
  if (!contracts.length) return null;
  return (
    <Card className="pb-2">
      <h2 className={`pb-2 ${heading}`}>{title}</h2>
      <ul className="divide-y divide-line border-t border-line">
        {contracts.map(({ id, version, madeOn, start }) => (
          <li key={id}>
            <Link href={`${path}/${id}`} className="press flex items-center justify-between gap-4 py-3.5">
              <span className="min-w-0">
                <span className="block text-[17px] leading-[23px] font-semibold">{t.contract.version(version, fullDate(start))}</span>
                <span className="block text-[15px] leading-5 text-soft">{t.contract.madeOn(fullDate(madeOn))}</span>
              </span>
              <span className="shrink-0 text-accent">
                <Icon name="next" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

type ContractPageProps = {
  contract: Contract;
  path: string;
  /** What to do now, above the print button. */
  lead?: ReactNode;
  /** On a phone: above the contract, because it says what is different, or why it does not count. */
  leadFirst?: boolean;
  children?: ReactNode;
};

/** The contract with the English text and the print button. The owner and the tenant see the same. */
export function ContractPage({ contract, path, lead, leadFirst = false, children }: ContractPageProps) {
  const { contract: say } = useWords().t;
  return (
    <div className={`${two} print:block`}>
      <ContractPaper contract={contract} />
      {/* On a phone all parts stand in one column, in their own order. */}
      <div className="flex min-w-0 flex-col gap-4 max-sm:contents print:hidden">
        {lead && <div className={`flex min-w-0 flex-col gap-4 print:hidden ${leadFirst ? "max-sm:order-1" : "max-sm:order-3"}`}>{lead}</div>}
        <Card className="flex min-w-0 flex-col gap-3 pb-5 max-sm:order-5 print:hidden">
          <p className="text-[17px] leading-[23px]">{say.sameCopy}</p>
          <PrintButton path={path} />
        </Card>
        {contract.rules.length > 0 ? <English rules={contract.rules} /> : (
          <div className="min-w-0 max-sm:order-4 print:hidden">
            <Hint icon="doc">{say.noRules}</Hint>
          </div>
        )}
        {children && <div className="flex min-w-0 flex-col gap-4 max-sm:order-6 print:hidden">{children}</div>}
      </div>
    </div>
  );
}
