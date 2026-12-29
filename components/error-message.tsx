import type { ReactNode } from "react";
import { AlertIcon } from "./icons";

export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex items-center gap-3 rounded-[18px] border-[1.5px] border-late bg-white px-[18px] py-3.5 text-base leading-[22px] font-medium">
      <AlertIcon />
      <p>{children}</p>
    </div>
  );
}
