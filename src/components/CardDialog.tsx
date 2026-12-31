"use client";

import { useEffect, useRef, useState } from "react";
import { getNearIssues, type SearchResult } from "@/app/actions/issues";
import type { Issue, Profile } from "@/lib/board";
import AssigneeDropdown from "./AssigneeDropdown";
import Comments from "./Comments";
import DeleteIssueButton from "./DeleteIssueButton";
import StatusDropdown from "./StatusDropdown";

export default function CardDialog({
  issue,
  profiles,
  onClose,
  onStatusChange,
  onAssigneeChange,
  onDelete,
}: {
  issue: Issue;
  profiles: Profile[];
  onClose: () => void;
  onStatusChange: (status: string) => void;
  onAssigneeChange: (assigneeId: string | null) => void;
  onDelete: () => Promise<void>;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/60 p-4 text-[15px] text-[#12262B] sm:py-12"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="card-title"
        className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-2xl focus:outline-none"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="card-title" className="min-w-0 wrap-break-word text-2xl font-bold leading-tight">
            {issue.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="h-11 cursor-pointer rounded-lg bg-[#E6EDEF] px-4 font-semibold hover:bg-[#D3E0E3]"
          >
            Close
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <StatusDropdown value={issue.status} onChange={onStatusChange} />
          <AssigneeDropdown value={issue.assigned_to} profiles={profiles} onChange={onAssigneeChange} />
        </div>

        <h3 className="mb-1 mt-6 text-lg font-bold">Description</h3>
        <p className="whitespace-pre-wrap wrap-break-word">{issue.description || "No description yet."}</p>

        <SimilarCards issue={issue} />
        <Comments issueId={issue.id} initialComments={issue.comments} />

        <div className="mt-6 border-t border-[#D5E0E3] pt-4">
          <DeleteIssueButton onDelete={onDelete} />
        </div>
      </div>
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
    <div className="mt-6 rounded-lg bg-[#E6EDEF] p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-bold">Similar cards</h3>
        <button
          type="button"
          onClick={findSimilar}
          disabled={isLoading}
          className="h-11 cursor-pointer rounded-lg px-3 font-semibold text-[#17505C] hover:bg-[#D3E0E3] disabled:opacity-60"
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
