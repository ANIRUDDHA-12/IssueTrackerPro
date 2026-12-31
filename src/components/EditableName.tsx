"use client";

import { useState } from "react";
import { NAME_MAX_LENGTH } from "@/lib/board";

/** A name that turns into a text field when clicked. Enter or leaving the field saves it. */
export default function EditableName({
  name,
  label,
  className,
  onRename,
}: {
  name: string;
  label: string;
  className: string;
  onRename: (name: string) => void;
}) {
  // Null while the name isn't being edited.
  const [draft, setDraft] = useState<string | null>(null);

  function save() {
    const newName = draft?.trim();
    if (newName && newName !== name) onRename(newName);
    setDraft(null);
  }

  if (draft === null) {
    return (
      <button
        type="button"
        title="Rename"
        onClick={() => setDraft(name)}
        className={`min-h-11 min-w-0 cursor-pointer wrap-anywhere rounded-lg px-1.5 text-left font-bold ${className}`}
      >
        {name}
      </button>
    );
  }

  return (
    <input
      autoFocus
      aria-label={label}
      maxLength={NAME_MAX_LENGTH}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onFocus={(e) => e.target.select()}
      onBlur={save}
      onKeyDown={(e) => {
        if (e.key === "Enter") save();
        if (e.key === "Escape") setDraft(null);
      }}
      className={`h-11 w-full min-w-0 rounded-lg border-2 border-[#17505C] bg-white px-1.5 font-bold text-[#12262B] ${className}`}
    />
  );
}
