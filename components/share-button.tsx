"use client";

import { useState } from "react";
import { useWords } from "./language";
import { Button, IconButton } from "./button";
import { Icon } from "./icons";

/** Opens the phone's own share box. Where there is none, it copies the words. "wide" is a full button, for the place of a home. */
export function ShareButton({ text, label, wide = false }: { text: string; label: string; wide?: boolean }) {
  const [news, setNews] = useState<"copied" | "notCopiedMap" | "notCopiedBelow" | null>(null);
  const { t } = useWords();

  async function share() {
    try {
      if (navigator.share) return await navigator.share({ text });
      await navigator.clipboard.writeText(text);
      setNews("copied");
    } catch (error) {
      if ((error as Error).name === "AbortError") return; // they closed the share box
      setNews(wide ? "notCopiedMap" : "notCopiedBelow");
    }
    setTimeout(() => setNews(null), 2000);
  }

  if (wide) {
    return (
      <Button look="second" onClick={share} className="[&>svg]:-mt-1">
        <Icon name="share" />
        <span aria-live="polite">{news ? t.common[news] : label}</span>
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <span role="status" className="pt-1 text-base font-semibold text-accent">
        {news && t.common[news]}
      </span>
      <IconButton icon="share" label={label} onClick={share} />
    </div>
  );
}
