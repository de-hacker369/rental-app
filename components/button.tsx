"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { Icon, type IconName } from "./icons";
import { useWords } from "./language";

const looks = {
  main: "bg-teal text-white",
  second: "border border-edge bg-card text-accent",
};

type ButtonProps = ComponentProps<"button"> & { look?: keyof typeof looks };

const shape =
  // The 4px on top centres Josefin Sans, which sits high in its line.
  "press flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[15px] px-4 pt-1 text-[19px] leading-[26px] font-semibold";

export function Button({ look = "main", type = "button", className = "", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`${shape} ${looks[look]} ${className}`}
      {...props}
    />
  );
}

/** Looks like a button, but opens another page. */
export function ButtonLink({ look = "main", className = "", ...props }: ComponentProps<typeof Link> & { look?: keyof typeof looks }) {
  return <Link className={`${shape} ${looks[look]} ${className}`} {...props} />;
}

const square = "press flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-[15px] bg-card text-ink";

type IconButtonProps = Omit<ComponentProps<"button">, "children"> & { icon: IconName; label: string };

export function IconButton({ icon, label, className = "", ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`${square} ${className}`}
      {...props}
    >
      <Icon name={icon} />
    </button>
  );
}

export function BackLink({ href, label }: { href: string; label?: string }) {
  const { t } = useWords();
  return (
    <Link href={href} aria-label={label ?? t.common.back} className={square}>
      <Icon name="back" />
    </Link>
  );
}
