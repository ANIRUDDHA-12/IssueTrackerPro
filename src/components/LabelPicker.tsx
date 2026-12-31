"use client";

import { LABEL_COLORS } from "@/lib/board";

export default function LabelPicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (labelColors: string[]) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">Labels</legend>
      <div className="grid grid-cols-4 gap-1.5">
        {LABEL_COLORS.map((label) => {
          const isOn = value.includes(label.id);
          return (
            <button
              key={label.id}
              type="button"
              aria-pressed={isOn}
              onClick={() => onChange(isOn ? value.filter((id) => id !== label.id) : [...value, label.id])}
              className="flex cursor-pointer flex-col items-center gap-1 rounded-lg p-1 text-[13px] hover:bg-[#E6EDEF]"
            >
              <span
                aria-hidden="true"
                className={`grid h-8 w-full place-items-center rounded-md text-base font-bold ${
                  label.id === "yellow" ? "text-[#12262B]" : "text-white"
                }`}
                style={{ backgroundColor: label.color }}
              >
                {isOn && "✓"}
              </span>
              {label.name}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
