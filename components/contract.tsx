import type { ReactNode } from "react";
import { swahiliDate, swahiliFacts, type Rule } from "@/lib/contract-words";
import type { Contract } from "@/lib/contracts";
import { firstName } from "@/lib/words";
import { Card, Paper } from "./cards";
import { Fold } from "./fold";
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
  <ol className={`flex flex-col gap-2 ${className}`}>
    {rules.map((rule, i) => (
      <li key={i} className="flex gap-3">
        <span className="w-4 shrink-0 text-right text-soft">{i + 1}</span>
        <span className="text-pretty">{rule[side]}</span>
      </li>
    ))}
  </ol>
);

/** The contract itself, in Swahili. It stays white in the dark theme, and it is the only thing on the printed page. */
function ContractPaper({ contract }: { contract: Contract }) {
  return (
    <article lang="sw">
      <Paper className="print-page pb-5! lg:px-7 lg:pt-6 lg:pb-7!">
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
        <p className="hidden pt-6 text-base leading-[22px] text-soft print:block">Prime Rentals</p>
      </Paper>
    </article>
  );
}

/** The same rules in English. On a phone they open with a tap. */
function English({ rules }: { rules: Rule[] }) {
  const text = (
    <>
      <Numbered rules={rules} side={1} className="text-base leading-[22px]" />
      <p className="pt-3 text-pretty text-[15px] leading-5 text-soft">Only the Swahili text counts.</p>
    </>
  );
  return (
    <>
      <Card className="pb-5 max-sm:hidden">
        <h2 className={`pb-3 ${heading}`}>In English</h2>
        {text}
      </Card>
      <Card className="pb-5 max-sm:order-first sm:hidden">
        <Fold words="Read it in English">
          <div className="pt-2">{text}</div>
        </Fold>
      </Card>
    </>
  );
}

/** The contract with the English text and the print button. The owner and the tenant see the same. */
export function ContractPage({ contract, path, children }: { contract: Contract; path: string; children?: ReactNode }) {
  return (
    <div className={`${two} print:block`}>
      <ContractPaper contract={contract} />
      <div className="flex flex-col gap-4 print:hidden">
        <Card className="flex flex-col gap-3 pb-5">
          <p className="text-[17px] leading-[23px]">Both sides see this same copy.</p>
          <PrintButton path={path} />
        </Card>
        {contract.rules.length > 0 ? <English rules={contract.rules} /> : <Hint icon="doc">The rules were not saved with this older contract, only the main facts.</Hint>}
        {children}
      </div>
    </div>
  );
}
