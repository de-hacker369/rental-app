"use client";

import { useState } from "react";
import { useInBrowser } from "./use-draft";
import { Icon } from "./icons";

/** A private link with Copy. After a tap it says "Copied" for 2 seconds. */
export function CopyLink({ path }: { path: string }) {
  const [news, setNews] = useState<"" | "Copied" | "Not copied">("");
  const inBrowser = useInBrowser();
  const link = `${inBrowser ? location.origin : ""}${path}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setNews("Copied");
    } catch {
      setNews("Not copied");
    }
    setTimeout(() => setNews(""), 2000);
  }

  return (
    <div className="flex items-center gap-3 rounded-[15px] bg-page pl-4">
      <span className="text-accent">
        <Icon name="link" />
      </span>
      <span className="min-w-0 grow truncate pt-1 text-[17px]" data-private-link>
        {link.replace(/^https?:\/\//, "")}
      </span>
      <button type="button" onClick={copy} className="press flex h-[52px] shrink-0 cursor-pointer items-center gap-1.5 px-4 text-[17px] font-semibold text-accent">
        {news === "Copied" && <Icon name="tick" />}
        <span className="pt-1" aria-live="polite">
          {news || "Copy"}
        </span>
      </button>
    </div>
  );
}
