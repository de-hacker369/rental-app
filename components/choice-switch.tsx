"use client";

/** A row of choices that changes what a list shows. The words hold the number, so nothing is hidden by surprise. */
export function ChoiceSwitch<Key extends string>({ label, choices, chosen, onChoose }: { label: string; choices: { key: Key; words: string }[]; chosen: Key; onChoose: (key: Key) => void }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-[18px] bg-card p-1">
      {choices.map(({ key, words }) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === chosen}
          onClick={() => onChoose(key)}
          className={`press h-12 cursor-pointer rounded-[14px] px-4 pt-1 text-[17px] whitespace-nowrap ${key === chosen ? "bg-teal font-semibold text-white" : ""}`}
        >
          {words}
        </button>
      ))}
    </div>
  );
}
