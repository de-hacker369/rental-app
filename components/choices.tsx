import { useId } from "react";

type ChoicesProps<Value extends string> = {
  label: string;
  /** The label is only for screen readers, because the choices say enough. */
  hideLabel?: boolean;
  name: string;
  value: Value;
  options: { value: Value; label: string }[];
  onChange: (value: Value) => void;
  /** For more choices than fit in one row. */
  wrap?: boolean;
  /** Three in each row. */
  three?: boolean;
};

/** The same as a list, for longer words. */
export function ChoiceList<Value extends string>({ label, name, value, options, error, onChange }: Omit<ChoicesProps<Value>, "value"> & { value: Value | null; error?: string }) {
  const id = useId();
  return (
    <fieldset aria-describedby={error ? id : undefined}>
      <legend className="pb-1 text-[19px] leading-[26px] font-semibold">{label}</legend>
      <div className="divide-y divide-line">
        {options.map((option) => (
          <label key={option.value} className="relative flex min-h-[52px] cursor-pointer items-center justify-between gap-4 pt-1 text-[17px] leading-[23px] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent">
            {option.label}
            <input type="radio" name={name} value={option.value} checked={option.value === value} onChange={() => onChange(option.value)} className="absolute inset-0 cursor-pointer appearance-none opacity-0" />
            <span aria-hidden="true" className={`size-6 shrink-0 rounded-full border-[1.5px] ${option.value === value ? "border-[7px] border-accent" : error ? "border-late" : "border-field"}`} />
          </label>
        ))}
      </div>
      {error && (
        <p id={id} role="alert" className="pt-1 text-[15px] leading-5 font-medium text-late">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/** A few choices next to each other. The chosen one is teal and also marked for screen readers. */
export function Choices<Value extends string>({ label, hideLabel = false, name, value, options, onChange, wrap = false, three = false }: ChoicesProps<Value>) {
  return (
    <fieldset>
      <legend className={hideLabel ? "sr-only" : "pb-2 text-base leading-[22px] font-semibold"}>{label}</legend>
      <div className={`gap-1.5 ${three ? "grid grid-cols-3" : wrap ? "flex flex-wrap" : "flex"}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className={`press relative flex min-h-12 cursor-pointer items-center justify-center rounded-[13px] border pt-1 text-center leading-[21px] text-balance ${wrap ? "min-w-11 px-3.5 lg:px-3" : "flex-1 px-1"} ${three ? "max-sm:text-[15px] max-sm:whitespace-nowrap" : ""} text-base has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-accent ${
              option.value === value ? "border-transparent bg-teal font-semibold text-white" : "border-field bg-card font-medium"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="absolute inset-0 cursor-pointer appearance-none opacity-0"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
