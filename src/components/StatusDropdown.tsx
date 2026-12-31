"use client";

import type { Board } from "@/lib/board";

export default function StatusDropdown({
  value,
  boards,
  onChange,
}: {
  value: string;
  // The card's own board comes first.
  boards: Board[];
  onChange: (listId: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5 font-semibold">
      List
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 min-w-0 cursor-pointer rounded-lg border border-[#6B858C] bg-white px-2.5 font-normal"
      >
        {boards.map((board, i) => (
          <optgroup key={board.id} label={i === 0 ? `${board.name} (this board)` : board.name}>
            {board.lists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
