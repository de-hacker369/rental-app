"use client";

import { useRouter } from "next/navigation";
import { IconButton } from "@/components/button";
import { lastList } from "@/lib/last-list";

/** Back to the list, with the same filters as before. */
export function BackToList() {
  const router = useRouter();
  return <IconButton icon="back" label="Back" onClick={() => router.push(lastList())} />;
}
