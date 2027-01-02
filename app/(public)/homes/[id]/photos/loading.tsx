"use client";

import { useWords } from "@/components/language";

export default function Loading() {
  const { t } = useWords();
  return (
    <div data-loading className="fixed inset-0 bg-[#08242c]">
      <p role="status" className="sr-only">
        {t.common.loading}
      </p>
    </div>
  );
}
