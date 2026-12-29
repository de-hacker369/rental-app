type ChoicesProps<Value extends string> = {
  label: string;
  name: string;
  value: Value;
  options: { value: Value; label: string }[];
  onChange: (value: Value) => void;
};

/** A few choices next to each other. The chosen one is teal and also marked for screen readers. */
export function Choices<Value extends string>({ label, name, value, options, onChange }: ChoicesProps<Value>) {
  return (
    <fieldset>
      <legend className="pb-2 text-base leading-[22px] font-semibold">{label}</legend>
      <div className="flex gap-1.5">
        {options.map((option) => (
          <label
            key={option.value}
            className={`press relative flex h-12 flex-1 cursor-pointer items-center justify-center rounded-[13px] border px-1 pt-1 text-base has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-accent ${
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
