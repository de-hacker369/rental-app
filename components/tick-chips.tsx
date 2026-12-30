"use client";

type TickChipsProps<Value extends string> = {
  label: string;
  options: { value: Value; label: string }[];
  chosen: Value[];
  onChange: (chosen: Value[]) => void;
};

/** Small boxes to tick, next to each other. More than one can be on. */
export function TickChips<Value extends string>({ label, options, chosen, onChange }: TickChipsProps<Value>) {
  return (
    <fieldset>
      <legend className="pb-2 text-base leading-[22px] font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const on = chosen.includes(option.value);
          return (
            <label
              key={option.value}
              className={`press relative flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[13px] border px-3.5 text-base lg:px-3 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-accent ${on ? "border-transparent bg-teal font-semibold text-white" : "border-field bg-card font-medium"}`}
            >
              <input
                type="checkbox"
                checked={on}
                onChange={() => onChange(on ? chosen.filter((value) => value !== option.value) : [...chosen, option.value])}
                className="absolute inset-0 cursor-pointer appearance-none opacity-0"
              />
              <span className="pt-1">{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
