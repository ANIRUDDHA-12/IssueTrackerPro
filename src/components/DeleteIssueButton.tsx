"use client";

import { useTransition } from "react";

export default function DeleteIssueButton({ onDelete }: { onDelete: () => Promise<void> }) {
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (window.confirm("Delete this card? This can't be undone.")) {
      startTransition(onDelete);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      className="h-11 cursor-pointer rounded-lg border border-[#A32A1C] px-4 font-semibold text-[#A32A1C] hover:bg-[#FBEDEA] disabled:opacity-50"
    >
      {isPending ? "Deleting…" : "Delete card"}
    </button>
  );
}
