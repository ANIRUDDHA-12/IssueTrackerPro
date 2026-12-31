"use client";

import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import type { Issue, Profile } from "@/lib/board";
import IssueCard from "./IssueCard";

export default function KanbanColumn({
  id,
  name,
  issues,
  profiles,
  isFiltered,
  onOpenCard,
  onAddCard,
}: {
  id: string;
  name: string;
  issues: Issue[];
  profiles: Profile[];
  isFiltered: boolean;
  onOpenCard: (id: string) => void;
  onAddCard: (title: string, status: string) => Promise<boolean>;
}) {
  // The drop area is the full board height, so short lists are easy to hit.
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <section ref={setNodeRef} aria-label={name} className="flex h-full w-75 shrink-0 flex-col">
      <div
        className={`flex min-h-0 flex-col rounded-xl p-2.5 transition-colors duration-150 ${
          isOver ? "bg-[#C6DAE0] ring-2 ring-[#F2B134]" : "bg-[#E6EDEF]"
        }`}
      >
        <div className="flex items-center gap-2 px-1.5 pb-2 pt-1">
          <h2 className="text-base font-bold">{name}</h2>
          <span className="text-[#48626A]">{issues.length}</span>
        </div>

        <div className="-mx-1 flex min-h-2 flex-col gap-2 overflow-y-auto px-1 py-0.5">
          {issues.map((issue) => (
            <IssueCard key={issue.id} issue={issue} profiles={profiles} onOpen={onOpenCard} />
          ))}
          {issues.length === 0 && (
            <p className="px-1.5 py-3 text-[#48626A]">
              {isFiltered ? "No cards match." : "No cards yet. Add one or drop it here."}
            </p>
          )}
        </div>

        <AddCard listName={name} onAdd={(title) => onAddCard(title, id)} />
      </div>
    </section>
  );
}

function AddCard({ listName, onAdd }: { listName: string; onAdd: (title: string) => Promise<boolean> }) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim() || isSaving) return;
    setIsSaving(true);
    const added = await onAdd(title.trim());
    setIsSaving(false);
    // On failure the text stays, so nothing has to be typed again.
    if (added) {
      setTitle("");
      setIsOpen(false);
    }
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Add a card to ${listName}`}
        className="mt-1.5 h-11 shrink-0 cursor-pointer rounded-lg px-2 text-left font-semibold text-[#2B4A52] hover:bg-[#D3E0E3]"
      >
        + Add a card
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
        aria-label="Card title"
        placeholder="What needs doing?"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        readOnly={isSaving}
        className="h-12 rounded-lg border-2 border-[#17505C] bg-white px-3 placeholder:text-[#546E76] focus:outline-none"
      />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isSaving}
          className="h-11 cursor-pointer rounded-lg bg-[#17505C] px-4 font-semibold text-white hover:bg-[#0D3A44] disabled:cursor-wait disabled:opacity-70"
        >
          {isSaving ? "Adding…" : "Add card"}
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
