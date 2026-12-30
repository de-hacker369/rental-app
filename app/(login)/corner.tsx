import type { ReactNode } from "react";

/** The Back button. On a big screen it sits in the corner of the photo. */
export const Corner = ({ children }: { children: ReactNode }) => <div className="sm:absolute sm:top-7 sm:left-7 [&>*]:sm:border [&>*]:sm:border-line">{children}</div>;
