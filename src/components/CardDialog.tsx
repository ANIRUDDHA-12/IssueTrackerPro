"use client";

import { useEffect, useRef, useState } from "react";
import { getNearIssues, type SearchResult } from "@/app/actions/issues";
import { type Board, type ChecklistItem, type Issue, type Profile } from "@/lib/board";
import AssigneeDropdown from "./AssigneeDropdown";
import Checklist from "./Checklist";
import Comments from "./Comments";
import DeleteIssueButton from "./DeleteIssueButton";
import DueDateField from "./DueDateField";
import { CardTags } from "./IssueCard";
import LabelPicker from "./LabelPicker";
import StatusDropdown from "./StatusDropdown";

type TextChange = { title?: string; description?: string };

const quietButton = "h-11 shrink-0 cursor-pointer rounded-lg px-3.5 font-semibold hover:bg-[#D3E0E3] disabled:opacity-60";

export default function CardDialog({
  issue,
  boards,
  profiles,
  onClose,
  onSaveText,
  onListChange,
  onAssigneeChange,
  onDetailsChange,
  onChecklistChange,
  onDelete,
}: {
  issue: Issue;
  // The card's own board comes first.
  boards: Board[];
  profiles: Profile[];
  onClose: () => void;
  onSaveText: (change: TextChange) => Promise<boolean>;
  onListChange: (listId: string) => void;
  onAssigneeChange: (assigneeId: string | null) => void;
  onDetailsChange: (change: Partial<Pick<Issue, "due_date" | "label_colors">>) => void;
  onChecklistChange: (update: (items: ChecklistItem[]) => ChecklistItem[]) => void;
  onDelete: () => Promise<void>;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  // A draft is null while that field isn't being edited.
  const [titleDraft, setTitleDraft] = useState<string | null>(null);
  const [descriptionDraft, setDescriptionDraft] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const description = issue.description ?? "";
  const isTitleChanged = titleDraft !== null && titleDraft.trim() !== issue.title;
  const isDescriptionChanged = descriptionDraft !== null && descriptionDraft.trim() !== description;
  const listName = boards[0].lists.find((list) => list.id === issue.list_id)?.name;

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  function canDiscard(isChanged: boolean) {
    return !isChanged || window.confirm("Discard your unsaved changes?");
  }

  function handleClose() {
    if (canDiscard(isTitleChanged || isDescriptionChanged)) onClose();
  }

  function cancelTitle() {
    if (canDiscard(isTitleChanged)) setTitleDraft(null);
  }

  function cancelDescription() {
    if (canDiscard(isDescriptionChanged)) setDescriptionDraft(null);
  }

  // The editor stays open until the save works, so typed text is never lost.
  async function save(change: TextChange) {
    setIsSaving(true);
    const saved = await onSaveText(change);
    setIsSaving(false);
    return saved;
  }

  async function saveTitle() {
    const title = titleDraft?.trim();
    if (!title || isSaving) return;
    if (!isTitleChanged || (await save({ title }))) setTitleDraft(null);
  }

  async function saveDescription() {
    if (descriptionDraft === null || isSaving) return;
    if (!isDescriptionChanged || (await save({ description: descriptionDraft.trim() }))) {
      setDescriptionDraft(null);
    }
  }

  // Escape leaves the field being edited, and only then the whole window.
  function cancelOnEscape(e: React.KeyboardEvent, cancel: () => void) {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    if (!isSaving) cancel();
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/60 p-4 text-[15px] text-[#12262B] sm:py-10"
      onPointerDown={(e) => e.target === e.currentTarget && handleClose()}
      onKeyDown={(e) => e.key === "Escape" && handleClose()}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-title"
        className="w-full max-w-4xl rounded-xl bg-white p-5 shadow-2xl focus:outline-none sm:p-7"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <CardTags issue={issue} />
            <p className="text-[#48626A]">In list: {listName}</p>
          </div>
          <button type="button" onClick={handleClose} className={`${quietButton} bg-[#E6EDEF]`}>
            Close
          </button>
        </div>

        {titleDraft === null ? (
          <div className="mt-2 flex items-start justify-between gap-4">
            <h2 id="card-title" className="min-w-0 wrap-break-word pt-1 text-[28px] font-bold leading-tight">
              {issue.title}
            </h2>
            <button type="button" onClick={() => setTitleDraft(issue.title)} className={quietButton}>
              Edit title
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveTitle();
            }}
            onKeyDown={(e) => cancelOnEscape(e, cancelTitle)}
            className="mt-2 space-y-2"
          >
            <h2 id="card-title" className="sr-only">
              {issue.title}
            </h2>
            <input
              autoFocus
              required
              aria-label="Title"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              readOnly={isSaving}
              className="h-13 w-full rounded-lg border-2 border-[#17505C] px-3 text-2xl font-bold focus:outline-none"
            />
            <EditorButtons isSaving={isSaving} canSave={titleDraft.trim() !== ""} onCancel={cancelTitle} />
          </form>
        )}

        <div className="mt-6 flex flex-wrap gap-x-10 gap-y-7">
          <div className="min-w-0 flex-[999_1_420px] space-y-7">
            <section>
              <div className="mb-1 flex min-h-11 items-center justify-between gap-4">
                <h3 className="text-lg font-bold">Description</h3>
                {descriptionDraft === null && (
                  <button type="button" onClick={() => setDescriptionDraft(description)} className={quietButton}>
                    {description ? "Edit description" : "Add a description"}
                  </button>
                )}
              </div>
              {descriptionDraft === null ? (
                <p className={`max-w-[65ch] whitespace-pre-wrap wrap-break-word ${description ? "" : "text-[#48626A]"}`}>
                  {description || "No description yet."}
                </p>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveDescription();
                  }}
                  onKeyDown={(e) => {
                    cancelOnEscape(e, cancelDescription);
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) saveDescription();
                  }}
                  className="space-y-2"
                >
                  <textarea
                    autoFocus
                    aria-label="Description"
                    placeholder="What should people know about this card?"
                    value={descriptionDraft}
                    onChange={(e) => setDescriptionDraft(e.target.value)}
                    readOnly={isSaving}
                    className="block field-sizing-content max-h-[50vh] min-h-36 w-full rounded-lg border-2 border-[#17505C] p-3 placeholder:text-[#546E76] focus:outline-none"
                  />
                  <EditorButtons isSaving={isSaving} canSave onCancel={cancelDescription} />
                </form>
              )}
            </section>
            <Checklist issueId={issue.id} items={issue.checklist_items} onItemsChange={onChecklistChange} />
            <Comments issueId={issue.id} comments={issue.comments} profiles={profiles} />
          </div>

          <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-4">
            <StatusDropdown value={issue.list_id} boards={boards} onChange={onListChange} />
            <AssigneeDropdown value={issue.assigned_to} profiles={profiles} onChange={onAssigneeChange} />
            <DueDateField value={issue.due_date} onChange={(due_date) => onDetailsChange({ due_date })} />
            <LabelPicker value={issue.label_colors} onChange={(label_colors) => onDetailsChange({ label_colors })} />
            <SimilarCards issue={issue} />
            <DeleteIssueButton onDelete={onDelete} />
          </div>
        </div>
      </div>
    </div>
  );
}

function EditorButtons({
  isSaving,
  canSave,
  onCancel,
}: {
  isSaving: boolean;
  canSave: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex gap-2">
      <button
        type="submit"
        disabled={isSaving || !canSave}
        className="h-11 cursor-pointer rounded-lg bg-[#17505C] px-4 font-semibold text-white hover:bg-[#0D3A44] disabled:cursor-default disabled:opacity-60"
      >
        {isSaving ? "Saving…" : "Save"}
      </button>
      <button type="button" disabled={isSaving} onClick={onCancel} className={quietButton}>
        Cancel
      </button>
    </div>
  );
}

function SimilarCards({ issue }: { issue: Issue }) {
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  async function findSimilar() {
    setIsLoading(true);
    const found = await getNearIssues(issue.id, issue.title, issue.description ?? "").catch(() => null);
    setResults(found);
    setHasFailed(found === null);
    setIsLoading(false);
  }

  return (
    <div className="rounded-lg bg-[#E6EDEF] p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h3 className="font-bold">Similar cards</h3>
        <button
          type="button"
          onClick={findSimilar}
          disabled={isLoading}
          className="-ml-3 h-11 cursor-pointer rounded-lg px-3 font-semibold text-[#17505C] hover:bg-[#D3E0E3] disabled:opacity-60"
        >
          {isLoading ? "Searching…" : "Find with AI"}
        </button>
      </div>
      {hasFailed && <p role="alert">The search didn&apos;t work. Try again in a moment.</p>}
      {results?.length === 0 && <p>No similar cards found.</p>}
      {results && results.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {results.map((ticket) => (
            <li key={ticket.id} className="flex justify-between gap-3">
              <span className="min-w-0 truncate">{ticket.title}</span>
              <span className="shrink-0 text-[#48626A]">{Math.round(ticket.similarity * 100)}% match</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
