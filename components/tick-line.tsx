import { useId, type ComponentProps, type ReactNode } from "react";
import { Shake } from "./shake";

/** One tick box with a sentence. The whole line can be tapped. */
export function TickLine({ children, error, shakeCount = 0, valid: _, onBlur: __, ...props }: Omit<ComponentProps<"input">, "type" | "id"> & { children: ReactNode; error?: string; shakeCount?: number; valid?: boolean }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Shake count={shakeCount}>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base leading-[22px]">
          <input type="checkbox" value="yes" aria-invalid={error ? true : undefined} aria-describedby={error ? id : undefined} className={`tick-box size-[22px] shrink-0 cursor-pointer ${error ? "border-late!" : ""}`} {...props} />
          <span className="pt-0.5 text-pretty">{children}</span>
        </label>
      </Shake>
      {error && (
        <p id={id} role="alert" className="text-[15px] leading-5 font-medium text-late">
          {error}
        </p>
      )}
    </div>
  );
}
