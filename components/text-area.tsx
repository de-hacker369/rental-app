import { useId, type ComponentProps } from "react";
import { Shake } from "./shake";

type Props = Omit<ComponentProps<"textarea">, "id"> & { label: string; hint?: string; error?: string; shakeCount?: number; valid?: boolean };

/** A field for a few sentences. */
export function TextArea({ label, hint, error, shakeCount = 0, valid: _, ...props }: Props) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-base leading-[22px] font-semibold">
        {label}
      </label>
      <Shake count={shakeCount} className="flex">
        <textarea
          id={id}
          rows={3}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`w-full rounded-[15px] border-[1.5px] bg-card px-4 pt-3.5 pb-2.5 text-lg leading-6 ${error ? "border-late" : "border-field"}`}
          {...props}
        />
      </Shake>
      {note && (
        <p id={`${id}-note`} role={error ? "alert" : undefined} className={`text-[15px] leading-5 ${error ? "font-medium text-late" : "text-soft"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
