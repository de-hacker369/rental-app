"use client";

import { useRouter } from "next/navigation";
import { IconButton } from "@/components/button";
import { useWords } from "@/components/language";
import { lastList } from "@/lib/last-list";

/** Back to the list, with the same filters as before. */
export function BackToList() {
  const router = useRouter();
  const { t } = useWords();
  return <IconButton icon="back" label={t.common.back} onClick={() => router.push(lastList())} />;
}
