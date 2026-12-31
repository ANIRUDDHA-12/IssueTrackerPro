"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { createBoard } from "@/app/actions/boards";
import { BOARD_COLORS, NAME_MAX_LENGTH, callServer, countCards, getBoardColor } from "@/lib/board";
import { ColorGrid } from "./ColorPicker";

type BoardTile = { id: string; name: string; color: string; cardCounts: number[] };

export default function BoardTiles({ boards }: { boards: BoardTile[] }) {
  return (
    <>
      {boards.length === 0 && <p className="mb-5">You have no boards yet. Create one to start adding cards.</p>}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] items-start gap-5">
        {boards.map((board) => (
          <Link
            key={board.id}
            href={`/dashboard/${board.id}`}
            className="flex min-h-48 flex-col justify-between gap-5 rounded-xl p-5 text-white transition-shadow hover:shadow-xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#F2B134]"
            style={{ backgroundColor: getBoardColor(board.color).board }}
          >
            <h2 className="wrap-anywhere text-xl font-bold leading-tight">{board.name}</h2>
            {/* A small picture of the board: one bar per list, longer when it holds more cards. */}
            <span aria-hidden="true" className="flex h-14 items-start gap-2">
              {board.cardCounts.map((count, i) => (
                <span
                  key={i}
                  className="flex-1 rounded bg-white/30"
                  style={{ height: `${Math.min(14 + count * 7, 56)}px` }}
                />
              ))}
            </span>
            <span>{countCards(board.cardCounts.reduce((sum, count) => sum + count, 0))}</span>
          </Link>
        ))}
        <CreateBoard />
      </div>
    </>
  );
}

function CreateBoard() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [colorId, setColorId] = useState(BOARD_COLORS[0].id);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || isSaving) return;
    setIsSaving(true);
    const result = await callServer(() => createBoard(name, colorId));
    if (result.success) {
      router.push(`/dashboard/${result.id}`);
      return;
    }
    toast.error(`Board not created. ${result.error}`);
    setIsSaving(false);
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="min-h-48 cursor-pointer rounded-xl border-2 border-dashed border-[#5F8790] text-lg font-semibold text-[#17505C] hover:bg-white/60"
      >
        Create a board
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => e.key === "Escape" && !isSaving && setIsOpen(false)}
      className="flex min-h-48 flex-col gap-4 rounded-xl bg-white p-5"
    >
      <label className="flex flex-col gap-1.5 font-semibold">
        Board name
        <input
          autoFocus
          required
          maxLength={NAME_MAX_LENGTH}
          value={name}
          onChange={(e) => setName(e.target.value)}
          readOnly={isSaving}
          className="h-11 rounded-lg border border-[#6B858C] px-3 font-normal"
        />
      </label>
      <fieldset>
        <legend className="mb-1.5 font-semibold">Colour</legend>
        <ColorGrid selectedId={colorId} onSelect={setColorId} />
      </fieldset>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isSaving}
          className="h-11 cursor-pointer rounded-lg bg-[#17505C] px-4 font-semibold text-white hover:bg-[#0D3A44] disabled:cursor-wait disabled:opacity-70"
        >
          {isSaving ? "Creating…" : "Create board"}
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={() => setIsOpen(false)}
          className="h-11 cursor-pointer rounded-lg px-3 font-semibold hover:bg-[#E6EDEF] disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
