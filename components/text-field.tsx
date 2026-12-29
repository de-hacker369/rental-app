import { useId, type ComponentProps } from "react";
import { Shake } from "./shake";

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  hint?: string;
  error?: string;
  /** Add 1 for each failed try, so the field shakes again. */
  shakeCount?: number;
};

export function TextField({ label, hint, error, shakeCount = 0, className = "", ...props }: TextFieldProps) {
  const id = useId();
  const note = error ?? hint;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-base leading-[22px] font-semibold">
        {label}
      </label>
      <Shake count={shakeCount}>
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`h-[52px] w-full rounded-[15px] border-[1.5px] bg-white px-4 pt-1 text-lg leading-6 placeholder:text-soft placeholder:opacity-100 ${error ? "border-late" : "border-field"}`}
          {...props}
        />
      </Shake>
      {note && (
        <p id={`${id}-note`} className={`text-[15px] leading-5 ${error ? "font-medium text-late" : "text-soft"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
