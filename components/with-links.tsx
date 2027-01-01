import Link from "next/link";

const places = { privacy: "/privacy", terms: "/terms" } as const;
type Place = keyof typeof places;

/**
 * A whole sentence with links in it, written as "I agree to the [Terms of use](terms)."
 * The links open a new tab, so a form stays as it was. "here" opens them in the same tab.
 */
export function WithLinks({ words, here = false, className = "" }: { words: string; here?: boolean; className?: string }) {
  const parts = words.split(/\[([^\]]+)\]\((privacy|terms)\)/);
  return parts.map((part, i) => {
    if (i % 3 === 0) return part;
    if (i % 3 === 2) return null; // the place of the link before it
    return (
      <Link key={i} href={places[parts[i + 1] as Place]} {...(!here && { target: "_blank", rel: "noopener" })} className={`font-semibold text-accent underline underline-offset-4 ${className}`}>
        {part}
      </Link>
    );
  });
}
