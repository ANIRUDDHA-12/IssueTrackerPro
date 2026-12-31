"use client";

import { useState, useTransition } from "react";
import { searchIssues, type SearchResult } from "@/app/actions/issues";

// Typing filters the board by text. "AI search" finds cards by meaning.
export default function SearchBox({
  query,
  onQueryChange,
  onOpenCard,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  onOpenCard: (id: string) => void;
}) {
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [isSearching, startTransition] = useTransition();

  function closeResults() {
    setResults(null);
    setHasFailed(false);
  }

  function handleSearch(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!query.trim()) return;
    startTransition(async () => {
      const matches = await searchIssues(query).catch(() => null);
      setResults(matches);
      setHasFailed(matches === null);
    });
  }

  return (
    <div className="relative max-w-xl flex-[1_1_260px]" onKeyDown={(e) => e.key === "Escape" && closeResults()}>
      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="search"
          id="card-search"
          aria-label="Search cards"
          value={query}
          onChange={(e) => {
            onQueryChange(e.target.value);
            closeResults();
          }}
          placeholder="Search cards"
          className="h-11 min-w-0 flex-1 rounded-lg border border-white/50 bg-white/10 px-3.5 placeholder:text-white/85"
        />
        <button
          type="submit"
          disabled={isSearching}
          className="h-11 cursor-pointer rounded-lg border border-white/50 px-3.5 font-semibold hover:bg-white/15 disabled:opacity-60"
        >
          {isSearching ? "Searching…" : "AI search"}
        </button>
      </form>

      {(results || hasFailed) && (
        <div className="absolute inset-x-0 top-13 z-40 rounded-xl bg-white p-3 text-[#12262B] shadow-2xl">
          <div className="flex items-center justify-between pl-2">
            <p className="font-bold">AI matches</p>
            <button
              type="button"
              onClick={closeResults}
              className="h-11 cursor-pointer rounded-lg px-3 font-semibold hover:bg-[#E6EDEF]"
            >
              Close
            </button>
          </div>
          {hasFailed && <p className="p-2">The search didn&apos;t work. Try again in a moment.</p>}
          {results?.length === 0 && <p className="p-2">No cards match. Try different words.</p>}
          {results?.map((ticket) => (
            <button
              key={ticket.id}
              type="button"
              onClick={() => {
                closeResults();
                onOpenCard(ticket.id);
              }}
              className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2 text-left hover:bg-[#E6EDEF]"
            >
              <span className="min-w-0 truncate font-medium">{ticket.title}</span>
              <span className="shrink-0 text-sm text-[#48626A]">{Math.round(ticket.similarity * 100)}% match</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
