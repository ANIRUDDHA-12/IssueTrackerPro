"use client";

import Link from "next/link";
import { logoutUser } from "@/app/actions/auth";
import { countCards, getBoardColor, type Board } from "@/lib/board";
import ColorPicker from "./ColorPicker";
import CreateIssueModal from "./CreateIssueModal";
import EditableName from "./EditableName";
import SearchBox from "./SearchBox";

export type QuickFilter = "all" | "mine" | "bugs" | "due";

const FILTERS: { id: QuickFilter; name: string }[] = [
  { id: "all", name: "All" },
  { id: "mine", name: "My cards" },
  { id: "bugs", name: "Bugs" },
  { id: "due", name: "Due soon" },
];

export default function BoardHeader({
  board,
  onRename,
  onColorChange,
  onDelete,
  search,
  onSearchChange,
  filter,
  onFilterChange,
  cardCount,
  onOpenCard,
}: {
  board: Board;
  onRename: (name: string) => void;
  onColorChange: (id: string) => void;
  // Undefined while the board still has cards.
  onDelete?: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  filter: QuickFilter;
  onFilterChange: (filter: QuickFilter) => void;
  cardCount: number;
  onOpenCard: (id: string) => void;
}) {
  const buttonStyle = "h-11 cursor-pointer rounded-lg border border-white/50 px-3.5 font-semibold hover:bg-white/15";

  return (
    <>
      <header
        className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-2.5 text-white transition-colors duration-300 motion-reduce:transition-none"
        style={{ backgroundColor: getBoardColor(board.color).bar }}
      >
        <Link href="/dashboard" className="flex h-11 items-center text-lg font-bold">
          IssueTracker Pro
        </Link>
        <SearchBox query={search} onQueryChange={onSearchChange} onOpenCard={onOpenCard} />
        <div className="ml-auto flex items-center gap-2">
          {board.lists.length > 0 && <CreateIssueModal listId={board.lists[0].id} />}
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
        <Link href="/dashboard" className={`${buttonStyle} flex items-center`}>
          All boards
        </Link>
        <h1 className="min-w-0 text-2xl">
          <EditableName
            name={board.name}
            label="Board name"
            className="hover:bg-white/15"
            onRename={onRename}
          />
        </h1>
        <p>{countCards(cardCount)}</p>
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
          <ColorPicker selectedId={board.color} onSelect={onColorChange} />
          {onDelete && (
            <button type="button" onClick={onDelete} className={buttonStyle}>
              Delete board
            </button>
          )}
        </div>
      </div>
    </>
  );
}
