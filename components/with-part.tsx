import type { ReactNode } from "react";

/** A whole sentence with something in its own look in it, such as an email address. In the sentence its place is {}. */
export function WithPart({ words, children }: { words: string; children: ReactNode }) {
  const [before, after] = words.split("{}");
  return (
    <>
      {before}
      {children}
      {after}
    </>
  );
}
