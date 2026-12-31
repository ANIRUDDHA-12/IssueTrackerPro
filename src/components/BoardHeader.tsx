"use client";

import Link from "next/link";
import { logoutUser } from "@/app/actions/auth";
import { countCards, getBoardColor, type Board } from "@/lib/board";
import { AskAiButton } from "./AskAi";
import ColorPicker, { BOARD_BUTTON } from "./ColorPicker";
import CreateIssueModal from "./CreateIssueModal";
import EditableName from "./EditableName";
import SearchBox from "./SearchBox";
import { usePopup } from "./usePopup";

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
  isSearchOpen,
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
  // Only matters on phones, where the search field is hidden at first.
  isSearchOpen: boolean;
  filter: QuickFilter;
  onFilterChange: (filter: QuickFilter) => void;
  cardCount: number;
  onOpenCard: (id: string) => void;
}) {
  const { isOpen: isMenuOpen, setIsOpen: setIsMenuOpen, containerRef: menuRef } = usePopup();
  const barColor = getBoardColor(board.color).bar;
  const activeFilter = FILTERS.find(({ id }) => id === filter)!;

  return (
    <>
      <header
        className={`flex flex-wrap items-center gap-x-5 gap-y-2 px-3 py-2.5 text-white transition-colors duration-300 motion-reduce:transition-none md:px-5 ${
          isSearchOpen ? "" : "max-md:hidden"
        }`}
        style={{ backgroundColor: barColor }}
      >
        <Link href="/dashboard" className="flex h-11 items-center text-lg font-bold max-md:hidden">
          IssueTracker Pro
        </Link>
        <SearchBox query={search} onQueryChange={onSearchChange} onOpenCard={onOpenCard} />
        <div className="ml-auto flex items-center gap-2 max-md:hidden">
          <AskAiButton className="border border-white/50 px-3.5 hover:bg-white/15" />
          {board.lists.length > 0 && <CreateIssueModal listId={board.lists[0].id} buttonText="New card" />}
          <form
            action={async () => {
              await logoutUser();
            }}
          >
            <button className="h-11 cursor-pointer rounded-lg px-3 font-semibold hover:bg-white/15">Log out</button>
          </form>
        </div>
      </header>

      <div
        className="flex items-center gap-x-1 px-1 py-1.5 text-white max-md:bg-(--bar-color) md:flex-wrap md:gap-x-4 md:gap-y-2 md:px-5 md:pb-3 md:pt-4"
        style={{ "--bar-color": barColor } as React.CSSProperties}
      >
        <Link
          href="/dashboard"
          className="flex h-11 shrink-0 items-center rounded-lg px-3 font-semibold hover:bg-white/15 md:border md:border-white/50 md:px-3.5"
        >
          <span className="max-md:hidden">All boards</span>
          <span className="md:hidden">Boards</span>
        </Link>
        <h1 className="min-w-0 text-lg max-md:flex-1 md:text-2xl">
          <EditableName
            name={board.name}
            label="Board name"
            className="hover:bg-white/15"
            onRename={onRename}
          />
        </h1>
        <p className="max-md:hidden">{countCards(cardCount)}</p>
        <div ref={menuRef} className="shrink-0 max-md:relative md:ml-auto">
          <button
            type="button"
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className={`h-11 cursor-pointer rounded-lg px-3 font-semibold md:hidden ${
              filter === "all" ? "hover:bg-white/15" : "bg-[#F2B134] text-[#12262B]"
            }`}
          >
            {filter === "all" ? "Menu" : activeFilter.name}
          </button>
          <div
            className={`flex max-md:absolute max-md:right-1 max-md:top-13 max-md:z-40 max-md:w-60 max-md:flex-col max-md:rounded-xl max-md:bg-white max-md:p-2 max-md:text-[#12262B] max-md:shadow-2xl md:flex-wrap md:gap-2 ${
              isMenuOpen ? "" : "max-md:hidden"
            }`}
          >
            {FILTERS.map(({ id, name }) => (
              <button
                key={id}
                type="button"
                aria-pressed={filter === id}
                onClick={() => {
                  onFilterChange(id);
                  setIsMenuOpen(false);
                }}
                className={`${BOARD_BUTTON} ${
                  filter === id ? "bg-[#F2B134] text-[#12262B] hover:bg-[#F2B134]! md:border-[#F2B134]" : ""
                }`}
              >
                {name}
              </button>
            ))}
            <ColorPicker selectedId={board.color} onSelect={onColorChange} />
            {onDelete && (
              <button type="button" onClick={onDelete} className={BOARD_BUTTON}>
                Delete board
              </button>
            )}
            <form
              className="md:hidden"
              action={async () => {
                await logoutUser();
              }}
            >
              <button className={BOARD_BUTTON}>Log out</button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
