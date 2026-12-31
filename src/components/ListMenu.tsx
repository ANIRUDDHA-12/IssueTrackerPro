"use client";

import { usePopup } from "./usePopup";

const itemStyle =
  "flex min-h-11 w-full cursor-pointer items-center rounded-lg px-3 text-left font-semibold hover:bg-[#E6EDEF]";

export default function ListMenu({
  listName,
  isDoneList,
  isEmpty,
  onMoveLeft,
  onMoveRight,
  onToggleDone,
  onDelete,
}: {
  listName: string;
  isDoneList: boolean;
  isEmpty: boolean;
  // Undefined when the list is already at that end.
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  onToggleDone: () => void;
  onDelete: () => void;
}) {
  const { isOpen, setIsOpen, containerRef } = usePopup();

  function choose(action: () => void) {
    setIsOpen(false);
    action();
  }

  return (
    <div ref={containerRef} className="relative ml-auto">
      <button
        type="button"
        aria-label={`Options for ${listName}`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="grid size-11 cursor-pointer place-items-center rounded-lg text-xl font-bold leading-none hover:bg-[#D3E0E3]"
      >
        <span aria-hidden="true">⋯</span>
      </button>
      {isOpen && (
        <div className="absolute right-0 top-12 z-40 w-64 rounded-xl bg-white p-2 shadow-2xl">
          {onMoveLeft && (
            <button type="button" onClick={() => choose(onMoveLeft)} className={itemStyle}>
              Move left
            </button>
          )}
          {onMoveRight && (
            <button type="button" onClick={() => choose(onMoveRight)} className={itemStyle}>
              Move right
            </button>
          )}
          <button type="button" onClick={() => choose(onToggleDone)} className={itemStyle}>
            {isDoneList ? "Cards here aren't finished" : "Cards here are finished"}
          </button>
          {isEmpty ? (
            <button type="button" onClick={() => choose(onDelete)} className={`${itemStyle} text-[#A32A1C]`}>
              Delete list
            </button>
          ) : (
            <p className="px-3 py-2 text-sm text-[#48626A]">To delete this list, move its cards first.</p>
          )}
        </div>
      )}
    </div>
  );
}
