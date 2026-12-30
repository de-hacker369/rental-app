"use client";

import { useState } from "react";
import { IconButton } from "@/components/button";

/** Opens the phone's own share box. Where there is none, it copies the receipt as words. */
export function ShareButton({ text }: { text: string }) {
  const [news, setNews] = useState("");

  async function share() {
    try {
      if (navigator.share) return await navigator.share({ text });
      await navigator.clipboard.writeText(text);
      setNews("Copied");
    } catch (error) {
      if ((error as Error).name === "AbortError") return; // they closed the share box
      setNews("Not copied. Use the button below");
    }
    setTimeout(() => setNews(""), 2000);
  }

  return (
    <div className="flex items-center gap-3">
      <span role="status" className="pt-1 text-base font-semibold text-accent">
        {news}
      </span>
      <IconButton icon="share" label="Share this receipt" onClick={share} />
    </div>
  );
}
