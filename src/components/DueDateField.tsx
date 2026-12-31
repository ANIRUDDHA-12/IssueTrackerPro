"use client";

import { useState } from "react";
import { isDueDate } from "@/lib/board";

export default function DueDateField({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (dueDate: string | null) => void;
}) {
  // Holds half-typed dates, which the browser reports as empty or as the year 0002.
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <div>
      <label className="flex flex-col gap-1.5 font-semibold">
        Due date
        <input
          type="date"
          min="2000-01-01"
          max="9999-12-31"
          value={draft ?? value ?? ""}
          onChange={(e) => {
            setDraft(e.target.value);
            if (isDueDate(e.target.value) && e.target.value !== value) onChange(e.target.value);
          }}
          onBlur={() => setDraft(null)}
          className="h-11 rounded-lg border border-[#6B858C] bg-white px-2.5 font-normal"
        />
      </label>
      {value && (
        <button
          type="button"
          onClick={() => {
            setDraft(null);
            onChange(null);
          }}
          className="-ml-3 h-11 cursor-pointer rounded-lg px-3 font-semibold text-[#17505C] hover:bg-[#E6EDEF]"
        >
          Remove due date
        </button>
      )}
    </div>
  );
}
