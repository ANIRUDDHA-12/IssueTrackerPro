"use client";

import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { createIssue, searchIssues, type SearchResult } from "@/app/actions/issues";

type ListChoice = { id: string; name: string };

const quietButton = "h-11 shrink-0 cursor-pointer rounded-lg px-3.5 font-semibold hover:bg-[#D3E0E3] disabled:opacity-60";
const fieldStyle =
  "w-full rounded-lg border border-[#6B858C] font-normal placeholder:text-[#546E76] focus:outline-2 focus:outline-[#17505C]";

/** The "New card" button and the window it opens. */
export default function CreateIssueModal({ lists, buttonText }: { lists: ListChoice[]; buttonText: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  function handleClose() {
    setIsOpen(false);
    buttonRef.current?.focus();
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(true)}
        className="h-11 cursor-pointer rounded-lg bg-[#F2B134] px-4 font-semibold text-[#12262B] hover:bg-[#FFC44D]"
      >
        {buttonText}
      </button>
      {isOpen && <NewCardDialog lists={lists} onClose={handleClose} />}
    </>
  );
}

function NewCardDialog({ lists, onClose }: { lists: ListChoice[]; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [similarCards, setSimilarCards] = useState<SearchResult[]>([]);
  const [isChecking, setIsChecking] = useState(false);

  // Look for cards that say the same thing, once typing pauses.
  useEffect(() => {
    if (title.trim().length < 5) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsChecking(true);
      const results = await searchIssues(title).catch(() => null);
      if (cancelled) return;
      // Only warn about cards that are at least a 60% match.
      setSimilarCards(results?.filter((card) => card.similarity >= 0.6) ?? []);
      setIsChecking(false);
    }, 800);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [title]);

  function handleTitleChange(value: string) {
    setTitle(value);
    setSimilarCards([]);
    setIsChecking(false);
  }

  function handleClose() {
    if (isSaving) return;
    const hasText = title.trim() !== "" || description.trim() !== "";
    if (!hasText || window.confirm("Discard this card?")) onClose();
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSaving) return;
    const formData = new FormData(e.currentTarget);
    setIsSaving(true);
    setError(null);
    const result = await createIssue(formData).catch(() => ({
      success: false,
      error: "Couldn't reach the server. Try again.",
    }));
    setIsSaving(false);
    // On failure the text stays, so nothing has to be typed again.
    if (!result.success) {
      setError(result.error ?? "The card couldn't be added. Try again.");
      return;
    }
    toast.success("Card added");
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/60 p-4 text-left text-[15px] text-[#12262B] sm:py-10"
      onPointerDown={(e) => e.target === e.currentTarget && handleClose()}
      onKeyDown={(e) => e.key === "Escape" && handleClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-card-title"
        className="w-full max-w-xl rounded-xl bg-white p-5 shadow-2xl sm:p-7"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="new-card-title" className="text-[28px] font-bold leading-tight">
            New card
          </h2>
          <button type="button" disabled={isSaving} onClick={handleClose} className={`${quietButton} bg-[#E6EDEF]`}>
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          {error && (
            <p role="alert" className="rounded-lg bg-[#FBDDD6] px-3.5 py-3 font-medium text-[#7F2114]">
              {error}
            </p>
          )}

          <label className="flex flex-col gap-1.5 font-semibold">
            Title
            <input
              autoFocus
              required
              name="title"
              autoComplete="off"
              placeholder="Login button is broken"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              readOnly={isSaving}
              className={`${fieldStyle} h-12 px-3.5`}
            />
          </label>

          <div role="status" className="empty:hidden">
            {isChecking && <p className="text-[#48626A]">Looking for similar cards…</p>}
            {similarCards.length > 0 && (
              <div className="rounded-lg bg-[#FDEFCF] px-3.5 py-3">
                <p className="font-bold">This might already be on a board</p>
                <ul className="mt-1.5 space-y-1">
                  {similarCards.map((card) => (
                    <li key={card.id} className="flex justify-between gap-3">
                      <span className="min-w-0 truncate">{card.title}</span>
                      <span className="shrink-0 text-[#48626A]">{Math.round(card.similarity * 100)}% match</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <label className="flex flex-col gap-1.5 font-semibold">
            <span>
              Description <span className="font-normal text-[#48626A]">(optional)</span>
            </span>
            <textarea
              name="description"
              placeholder="What should people know about this card?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit();
              }}
              readOnly={isSaving}
              className={`${fieldStyle} block field-sizing-content max-h-[40vh] min-h-28 p-3.5`}
            />
          </label>

          <label className="flex flex-col gap-1.5 font-semibold">
            List
            <select
              name="list_id"
              disabled={isSaving}
              className={`${fieldStyle} h-12 min-w-0 cursor-pointer bg-white px-2.5`}
            >
              {lists.map((list) => (
                <option key={list.id} value={list.id}>
                  {list.name}
                </option>
              ))}
            </select>
          </label>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isSaving}
              className="h-11 cursor-pointer rounded-lg bg-[#17505C] px-4 font-semibold text-white hover:bg-[#0D3A44] disabled:cursor-wait disabled:opacity-70"
            >
              {isSaving ? "Adding…" : "Add card"}
            </button>
            <button type="button" disabled={isSaving} onClick={handleClose} className={quietButton}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
