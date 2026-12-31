"use client";

import { useEffect, useRef, useState } from "react";
import { BOARD_COLORS } from "@/lib/board";

export default function ColorPicker({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function closeOutside(e: PointerEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setIsOpen(false);
    }
    function closeOnEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="h-11 cursor-pointer rounded-lg border border-white/50 px-3.5 font-semibold hover:bg-white/15"
      >
        Change colour
      </button>
      {isOpen && (
        <div className="absolute right-0 top-13 z-40 w-76 rounded-xl bg-white p-4 text-[#12262B] shadow-2xl">
          <p className="mb-3 font-bold">Board colour</p>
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
          <p className="mt-3 text-sm text-[#48626A]">Only you see this colour, in this browser.</p>
        </div>
      )}
    </div>
  );
}
