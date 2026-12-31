"use client";

import Link from "next/link";
import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import { BOARD_COLORS, getBoardColor, type Issue, type Profile } from "@/lib/board";
import { CardFace } from "./IssueCard";

const LISTS = ["To do", "In progress", "In review", "Done"];

const PEOPLE: Profile[] = [
  { id: "asha", email: "asha@example.com" },
  { id: "ravi", email: "ravi@example.com" },
  { id: "mona", email: "mona@example.com" },
];

function sampleCard(id: string, list: string, title: string, details: Partial<Issue>): Issue {
  return {
    id,
    title,
    description: null,
    list_id: list,
    status: "OPEN",
    priority: "LOW",
    type: "TASK",
    assigned_to: null,
    position: 0,
    due_date: null,
    label_colors: [],
    checklist_items: [],
    comments: [],
    ...details,
  };
}

const CARDS = [
  sampleCard("1", "To do", "Password reset email arrives twice", { type: "BUG", priority: "HIGH", assigned_to: "asha" }),
  sampleCard("2", "To do", "Let people sort a list by due date", { type: "FEATURE", label_colors: ["blue"] }),
  sampleCard("3", "To do", "Write the first-run help text", { assigned_to: "ravi" }),
  sampleCard("4", "In progress", "Login button does nothing on Safari", {
    type: "BUG",
    priority: "CRITICAL",
    assigned_to: "mona",
  }),
  sampleCard("5", "In progress", "Show who is viewing the board", { type: "FEATURE", assigned_to: "asha" }),
  sampleCard("6", "In review", "Warn about duplicate cards while typing", {
    type: "FEATURE",
    label_colors: ["purple", "green"],
    assigned_to: "ravi",
  }),
  sampleCard("7", "In review", "Shrink the images on the home page", {}),
  sampleCard("8", "Done", "Send a Discord message when a card is done", { assigned_to: "mona" }),
  sampleCard("9", "Done", "Comments show the wrong date", { type: "BUG" }),
];

// Left and right arrows carry a picked-up card one list at a time.
const moveByList: KeyboardCoordinateGetter = (event, { currentCoordinates, context }) => {
  const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.code];
  const [first, second] = [...context.droppableRects.values()];
  if (!direction || !second) return;
  event.preventDefault();
  return { ...currentCoordinates, x: currentCoordinates.x + direction * (second.left - first.left) };
};

/** The top of the home page: a sample board to play with. Nothing here is saved. */
export default function HomeHero() {
  const [colorId, setColorId] = useState(BOARD_COLORS[0].id);
  const [cards, setCards] = useState(CARDS);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const color = getBoardColor(colorId);
  const draggingCard = cards.find((card) => card.id === draggingId);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: moveByList })
  );

  /** A moved card goes to the top of its new list. */
  function moveCard(id: string, list: string) {
    setCards((all) => {
      const card = all.find((item) => item.id === id);
      if (!card || card.list_id === list) return all;
      return [{ ...card, list_id: list }, ...all.filter((item) => item !== card)];
    });
  }

  return (
    <div
      className="text-white transition-colors duration-300 motion-reduce:transition-none"
      style={{ backgroundColor: color.board }}
    >
      <header
        className="flex items-center justify-between gap-2 px-5 py-2.5 transition-colors duration-300 motion-reduce:transition-none md:px-8"
        style={{ backgroundColor: color.bar }}
      >
        <p className="text-lg font-bold">IssueTracker Pro</p>
        <nav aria-label="Account" className="flex shrink-0 gap-1 md:gap-2">
          <Link href="/login" className="flex h-11 items-center rounded-lg px-3 font-semibold hover:bg-white/15">
            Log in
          </Link>
          <Link
            href="/signUp"
            className="flex h-11 items-center rounded-lg bg-[#F2B134] px-4 font-semibold text-[#12262B] hover:bg-[#FFC44D] max-md:hidden"
          >
            Create account
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-[1320px] px-5 pb-12 pt-10 md:px-8 md:pb-14 md:pt-16">
        <h1 className="max-w-[17ch] text-[clamp(36px,5vw,68px)] font-bold leading-[1.04] tracking-[-0.025em]">
          See every bug and task on one shared board
        </h1>
        <p className="mt-5 max-w-[54ch] text-lg">
          Make a list for each stage, drag cards as the work moves, and everyone on the board sees it straight away.
        </p>
        <Link
          href="/signUp"
          className="mt-6 flex h-12 w-fit items-center rounded-lg bg-[#F2B134] px-5 font-semibold text-[#12262B] hover:bg-[#FFC44D] md:hidden"
        >
          Create account
        </Link>

        <div className="mb-3.5 mt-9 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="font-semibold">Try it here: drag a card, or pick a board colour.</p>
          <div role="group" aria-label="Board colour" className="grid grid-cols-8 gap-2 max-sm:w-full">
            {BOARD_COLORS.map(({ id, name, board }) => (
              <button
                key={id}
                type="button"
                aria-label={name}
                title={name}
                aria-pressed={id === colorId}
                onClick={() => setColorId(id)}
                className={`h-11 cursor-pointer rounded-lg border-3 sm:w-11 ${
                  id === colorId ? "border-[#F2B134]" : "border-white/60 hover:border-white"
                }`}
                style={{ backgroundColor: board }}
              />
            ))}
          </div>
        </div>

        <DndContext
          id="sample-board"
          sensors={sensors}
          collisionDetection={closestCenter}
          accessibility={{
            screenReaderInstructions: {
              draggable:
                "Press Space to pick up this card, the left and right arrow keys to choose a list, and Space to drop it.",
            },
          }}
          onDragStart={({ active }) => setDraggingId(String(active.id))}
          onDragCancel={() => setDraggingId(null)}
          onDragEnd={({ active, over }) => {
            if (over) moveCard(String(active.id), String(over.id));
            setDraggingId(null);
          }}
        >
          <div className="flex gap-3.5 overflow-x-auto p-0.5 pb-2 text-[15px]">
            {LISTS.map((list) => (
              <SampleList key={list} name={list} cards={cards.filter((card) => card.list_id === list)} />
            ))}
          </div>
          <DragOverlay dropAnimation={null}>
            {draggingCard && (
              <div className="rotate-3 cursor-grabbing rounded-lg text-[15px] shadow-2xl motion-reduce:rotate-0">
                <CardFace issue={draggingCard} profiles={PEOPLE} />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      </main>
    </div>
  );
}

function SampleList({ name, cards }: { name: string; cards: Issue[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: name });
  return (
    <section
      ref={setNodeRef}
      aria-label={name}
      className={`flex min-h-75 flex-[1_0_270px] flex-col gap-2 rounded-xl p-2.5 text-[#12262B] transition-colors duration-150 ${
        isOver ? "bg-[#C6DAE0] ring-2 ring-[#F2B134]" : "bg-[#E6EDEF]"
      }`}
    >
      <h2 className="px-1.5 py-1 text-base font-bold">
        {name} <span className="font-normal text-[#48626A]">{cards.length}</span>
      </h2>
      {cards.map((card) => (
        <SampleCard key={card.id} card={card} />
      ))}
    </section>
  );
}

function SampleCard({ card }: { card: Issue }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: card.id });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={`cursor-grab touch-manipulation select-none rounded-lg shadow-sm transition-shadow hover:shadow-lg focus-visible:outline-3 focus-visible:outline-[#F2B134] ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      <CardFace issue={card} profiles={PEOPLE} />
    </div>
  );
}
