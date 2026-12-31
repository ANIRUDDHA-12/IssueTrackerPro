"use client";

import { useState } from "react";

/** A button that opens a one-line form, used to add cards and lists. */
export default function AddForm({
  openText,
  openLabel,
  openClassName,
  inputLabel,
  placeholder,
  maxLength,
  submitText,
  onAdd,
}: {
  openText: string;
  openLabel?: string;
  openClassName: string;
  inputLabel: string;
  placeholder: string;
  maxLength?: number;
  submitText: string;
  onAdd: (text: string) => Promise<boolean>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!text.trim() || isSaving) return;
    setIsSaving(true);
    const added = await onAdd(text.trim());
    setIsSaving(false);
    // On failure the text stays, so nothing has to be typed again.
    if (added) {
      setText("");
      setIsOpen(false);
    }
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={openLabel}
        className={`h-11 shrink-0 cursor-pointer rounded-lg text-left font-semibold ${openClassName}`}
      >
        {openText}
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => e.key === "Escape" && !isSaving && setIsOpen(false)}
      className="mt-2 flex shrink-0 flex-col gap-2"
    >
      <input
        autoFocus
        aria-label={inputLabel}
        placeholder={placeholder}
        maxLength={maxLength}
        value={text}
        onChange={(e) => setText(e.target.value)}
        readOnly={isSaving}
        className="h-12 rounded-lg border-2 border-[#17505C] bg-white px-3 placeholder:text-[#546E76] focus:outline-none"
      />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isSaving}
          className="h-11 cursor-pointer rounded-lg bg-[#17505C] px-4 font-semibold text-white hover:bg-[#0D3A44] disabled:cursor-wait disabled:opacity-70"
        >
          {isSaving ? "Adding…" : submitText}
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={() => setIsOpen(false)}
          className="h-11 cursor-pointer rounded-lg px-3 font-semibold hover:bg-[#D3E0E3] disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
