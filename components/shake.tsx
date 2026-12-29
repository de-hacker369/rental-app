import type { ReactNode } from "react";

/** Shakes its content once each time `count` goes up. Always show a written message too. */
export function Shake({ count, className, children }: { count: number; className?: string; children: ReactNode }) {
  const name = count === 0 ? undefined : count % 2 === 1 ? "a" : "b";
  return <div data-shake={name} className={className}>{children}</div>;
}
