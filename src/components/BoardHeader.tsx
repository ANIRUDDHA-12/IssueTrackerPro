"use client";

import { logoutUser } from "@/app/actions/auth";
import type { BOARD_COLORS } from "@/lib/board";
import ColorPicker from "./ColorPicker";
import CreateIssueModal from "./CreateIssueModal";
import SearchBox from "./SearchBox";

export type QuickFilter = "all" | "mine" | "bugs" | "due";

const FILTERS: { id: QuickFilter; name: string }[] = [
  { id: "all", name: "All" },
  { id: "mine", name: "My cards" },
  { id: "bugs", name: "Bugs" },
  { id: "due", name: "Due soon" },
];

export default function BoardHeader({
  color,
  onColorChange,
  search,
  onSearchChange,
  filter,
  onFilterChange,
  cardCount,
  onOpenCard,
}: {
  color: (typeof BOARD_COLORS)[number];
  onColorChange: (id: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  filter: QuickFilter;
  onFilterChange: (filter: QuickFilter) => void;
  cardCount: number;
  onOpenCard: (id: string) => void;
}) {
  return (
    <>
      <header
        className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-2.5 text-white transition-colors duration-300 motion-reduce:transition-none"
        style={{ backgroundColor: color.bar }}
      >
        <p className="text-lg font-bold">IssueTracker Pro</p>
        <SearchBox query={search} onQueryChange={onSearchChange} onOpenCard={onOpenCard} />
        <div className="ml-auto flex items-center gap-2">
          <CreateIssueModal />
          <form
            action={async () => {
              await logoutUser();
            }}
          >
            <button className="h-11 cursor-pointer rounded-lg px-3 font-semibold hover:bg-white/15">Log out</button>
          </form>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 pb-3 pt-4 text-white">
        <h1 className="text-2xl font-bold">Issues</h1>
        <p>{cardCount === 1 ? "1 card" : `${cardCount} cards`}</p>
        <div className="ml-auto flex flex-wrap gap-2">
          {FILTERS.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => onFilterChange(id)}
              className={`h-11 cursor-pointer rounded-lg border px-3.5 font-semibold ${
                filter === id
                  ? "border-[#F2B134] bg-[#F2B134] text-[#12262B]"
                  : "border-white/50 hover:bg-white/15"
              }`}
            >
              {name}
            </button>
          ))}
          <ColorPicker selectedId={color.id} onSelect={onColorChange} />
        </div>
      </div>
    </>
  );
}
