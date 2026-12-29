import type { ComponentProps } from "react";
import { Icon, type IconName } from "./icons";

const looks = {
  main: "bg-teal text-white",
  second: "border border-edge bg-card text-accent",
};

type ButtonProps = ComponentProps<"button"> & { look?: keyof typeof looks };

export function Button({ look = "main", type = "button", className = "", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      // The 4px on top centres Josefin Sans, which sits high in its line.
      className={`press flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[15px] px-4 pt-1 text-[19px] leading-[26px] font-semibold ${looks[look]} ${className}`}
      {...props}
    />
  );
}

type IconButtonProps = Omit<ComponentProps<"button">, "children"> & { icon: IconName; label: string };

export function IconButton({ icon, label, className = "", ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`press flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-[15px] bg-card text-ink ${className}`}
      {...props}
    >
      <Icon name={icon} />
    </button>
  );
}
