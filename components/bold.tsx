import { Fragment } from "react";

/** Words between ** and ** stand out. So a sentence with a bold amount is still one whole sentence in the lists. */
export const Bold = ({ children }: { children: string }) => children.split("**").map((part, i) => (i % 2 ? <strong key={i} className="font-semibold text-ink">{part}</strong> : <Fragment key={i}>{part}</Fragment>));
