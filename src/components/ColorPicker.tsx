"use client";

import { BOARD_COLORS } from "@/lib/board";
import { usePopup } from "./usePopup";

// On phones these buttons are rows in the board menu.
export const BOARD_BUTTON =
  "h-11 cursor-pointer rounded-lg px-3.5 font-semibold max-md:w-full max-md:text-left max-md:hover:bg-[#E6EDEF] md:border md:border-white/50 md:hover:bg-white/15";

export default function ColorPicker({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const { isOpen, setIsOpen, containerRef } = usePopup();

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={BOARD_BUTTON}
      >
        Change colour
      </button>
      {isOpen && (
        <div className="absolute right-0 top-13 z-40 w-76 rounded-xl bg-white p-4 text-[#12262B] shadow-2xl">
          <p className="mb-3 font-bold">Board colour</p>
          <ColorGrid selectedId={selectedId} onSelect={onSelect} />
          <p className="mt-3 text-sm text-[#48626A]">Everyone who opens this board sees this colour.</p>
        </div>
      )}
    </div>
  );
}

export function ColorGrid({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {BOARD_COLORS.map((color) => (
        <button
          key={color.id}
          type="button"
          aria-pressed={color.id === selectedId}
          onClick={() => onSelect(color.id)}
          className="flex cursor-pointer flex-col items-center gap-1 rounded-lg p-1 text-[13px] hover:bg-[#E6EDEF]"
        >
          <span
            className={`h-11 w-full rounded-md ${
              color.id === selectedId ? "ring-3 ring-[#F2B134] ring-offset-2" : ""
            }`}
            style={{ backgroundColor: color.board }}
          />
          {color.name}
        </button>
      ))}
    </div>
  );
}
