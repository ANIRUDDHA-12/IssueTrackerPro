"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { addChecklistItem, deleteChecklistItem, setChecklistItemDone } from "@/app/actions/checklist";
import type { ChecklistItem } from "@/lib/board";

const OFFLINE = {
  success: false,
  error: "Couldn't reach the server. Check your connection and try again.",
};

export default function Checklist({
  issueId,
  items,
  onItemsChange,
}: {
  issueId: string;
  items: ChecklistItem[];
  onItemsChange: (update: (items: ChecklistItem[]) => ChecklistItem[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  // Ticks show at once. They sit on top of the saved items, so a failed save undoes itself.
  const [pendingTicks, setPendingTicks] = useState<Record<string, boolean>>({});
  const [removingIds, setRemovingIds] = useState<string[]>([]);

  const shownItems = items
    .map((item) => ({ ...item, is_done: pendingTicks[item.id] ?? item.is_done }))
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const doneCount = shownItems.filter((item) => item.is_done).length;

  async function handleAdd(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!draft.trim() || isAdding) return;
    setIsAdding(true);
    const result: Awaited<ReturnType<typeof addChecklistItem>> = await addChecklistItem(
      issueId,
      draft.trim()
    ).catch(() => OFFLINE);
    setIsAdding(false);
    const { item } = result;
    // On failure the text stays, so nothing has to be typed again.
    if (!item) {
      toast.error(`Item not added. ${result.error}`);
      return;
    }
    setDraft("");
    onItemsChange((all) => (all.some((other) => other.id === item.id) ? all : [...all, item]));
  }

  async function handleTick(id: string, isDone: boolean) {
    setPendingTicks((all) => ({ ...all, [id]: isDone }));
    const result = await setChecklistItemDone(id, isDone).catch(() => OFFLINE);
    if (result.success) {
      onItemsChange((all) => all.map((item) => (item.id === id ? { ...item, is_done: isDone } : item)));
    } else {
      toast.error(`Change not saved. ${result.error}`);
    }
    setPendingTicks((all) => {
      // A newer tick of the same item is still being saved.
      if (all[id] !== isDone) return all;
      const rest = { ...all };
      delete rest[id];
      return rest;
    });
  }

  async function handleRemove(id: string) {
    setRemovingIds((all) => [...all, id]);
    const result = await deleteChecklistItem(id).catch(() => OFFLINE);
    if (result.success) onItemsChange((all) => all.filter((item) => item.id !== id));
    else toast.error(`Item not removed. ${result.error}`);
    setRemovingIds((all) => all.filter((other) => other !== id));
  }

  return (
    <section>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-lg font-bold">Checklist</h3>
        {shownItems.length > 0 && (
          <p className="text-[#48626A]">
            {doneCount} of {shownItems.length} done
          </p>
        )}
      </div>

      {shownItems.length > 0 && (
        <>
          <div aria-hidden="true" className="mb-1.5 mt-2.5 h-2 overflow-hidden rounded bg-[#D5E0E3]">
            <div
              className="h-full bg-[#17505C] transition-[width] duration-200 motion-reduce:transition-none"
              style={{ width: `${(doneCount / shownItems.length) * 100}%` }}
            />
          </div>
          <ul>
            {shownItems.map((item) => {
              const isRemoving = removingIds.includes(item.id);
              return (
                <li key={item.id} className={`flex items-center gap-2 ${isRemoving ? "opacity-50" : ""}`}>
                  <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 py-1.5">
                    <input
                      type="checkbox"
                      checked={item.is_done}
                      disabled={isRemoving}
                      onChange={(e) => handleTick(item.id, e.target.checked)}
                      className="size-5 shrink-0 cursor-pointer accent-[#17505C]"
                    />
                    <span className={`min-w-0 wrap-break-word ${item.is_done ? "text-[#48626A] line-through" : ""}`}>
                      {item.text}
                    </span>
                  </label>
                  <button
                    type="button"
                    disabled={isRemoving}
                    onClick={() => handleRemove(item.id)}
                    aria-label={`Remove ${item.text}`}
                    className="h-11 shrink-0 cursor-pointer rounded-lg px-3 text-[#48626A] hover:bg-[#E6EDEF] hover:text-[#12262B]"
                  >
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <form onSubmit={handleAdd} className="mt-2 flex flex-wrap gap-2">
        <input
          aria-label="New checklist item"
          placeholder="Add an item"
          maxLength={500}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          readOnly={isAdding}
          className="h-11 min-w-0 flex-[1_1_220px] rounded-lg border border-[#6B858C] px-3 placeholder:text-[#546E76]"
        />
        <button
          type="submit"
          disabled={isAdding}
          className="h-11 cursor-pointer rounded-lg bg-[#17505C] px-4 font-semibold text-white hover:bg-[#0D3A44] disabled:opacity-70"
        >
          {isAdding ? "Adding…" : "Add item"}
        </button>
      </form>
    </section>
  );
}
