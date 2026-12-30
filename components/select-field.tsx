import { useId, type ComponentProps } from "react";
import { Icon } from "./icons";
import { Shake } from "./shake";

type SelectFieldProps = Omit<ComponentProps<"select">, "id"> & {
  label: string;
  /** The label is only for screen readers, because the first choice says enough. */
  hideLabel?: boolean;
  options: { value: string; label: string }[];
  /** The words before a choice is made. */
  empty?: string;
  error?: string;
  shakeCount?: number;
  valid?: boolean;
};

/** Looks like a text field, and opens the phone's own list. */
export function SelectField({ label, hideLabel = false, options, empty, error, shakeCount = 0, valid, ...props }: SelectFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "text-base leading-[22px] font-semibold"}>
        {label}
      </label>
      <Shake count={shakeCount} className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-note` : undefined}
          className={`h-[52px] w-full cursor-pointer appearance-none truncate rounded-[15px] border-[1.5px] bg-card pt-1 pr-12 pl-4 text-lg leading-6 ${error ? "border-late" : "border-field"}`}
          {...props}
        >
          {empty && <option value="">{empty}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-accent" data-valid={valid || undefined}>
          <span className="rotate-90">
            <Icon name="next" />
          </span>
        </span>
      </Shake>
      {error && (
        <p id={`${id}-note`} role="alert" className="text-[15px] leading-5 font-medium text-late">
          {error}
        </p>
      )}
    </div>
  );
}
