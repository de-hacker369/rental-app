"use client";

import { useState } from "react";
import { useWords } from "./language";
import { Button } from "./button";
import { CopyLink } from "./copy-link";
import { Icon } from "./icons";

/** On a phone the help would open behind the menu at the bottom, so the page moves to it. */
const show = (help: HTMLDivElement | null) => help?.scrollIntoView({ block: "center" });

/**
 * Opens the print screen of the phone or computer, where people print or save a PDF.
 * Some iPhones do nothing when the app was opened from the home screen, and they do not say so. Then a short help appears.
 */
export function PrintButton({ path }: { path: string }) {
  const [help, setHelp] = useState(false);
  const { t } = useWords();

  function print() {
    let opened = false;
    const yes = () => (opened = true);
    addEventListener("beforeprint", yes, { once: true });
    try {
      window.print();
    } catch {
      // The help below says what to do.
    }
    setTimeout(() => {
      removeEventListener("beforeprint", yes);
      setHelp(!opened);
    }, 1000);
  }

  return (
    <>
      <Button look="second" onClick={print} className="[&>svg]:-mt-1">
        <Icon name="down" /> {t.common.print}
      </Button>
      <div role="status">
        {help && (
          <div ref={show} className="flex flex-col gap-3 pt-1">
            <h3 className="text-[17px] leading-[23px] font-semibold">{t.common.printHelpTitle}</h3>
            <p className="text-pretty text-base leading-[22px]">{t.common.printHelp}</p>
            <CopyLink path={path} />
          </div>
        )}
      </div>
    </>
  );
}
