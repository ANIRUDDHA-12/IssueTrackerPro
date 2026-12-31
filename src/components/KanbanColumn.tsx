"use client";

import { useLayoutEffect, useRef } from "react";
import { useDroppable } from "@dnd-kit/core";
import type { BoardList, Issue, Profile } from "@/lib/board";
import AddForm from "./AddForm";
import EditableName from "./EditableName";
import IssueCard from "./IssueCard";

function getCardElements(listId: string) {
  return [...document.querySelectorAll<HTMLElement>(`#cards-${listId} [data-card-id]`)];
}

/** Counts the cards above the pointer. offsetTop is used because it ignores sliding cards. */
export function getDropIndex(listId: string, pointerY: number, draggingId: string) {
  const listTop = document.getElementById(`cards-${listId}`)!.getBoundingClientRect().top;
  return getCardElements(listId).filter(
    (card) =>
      card.dataset.cardId !== draggingId &&
      listTop + card.offsetTop + card.offsetHeight / 2 < pointerY
  ).length;
}

export default function KanbanColumn({
  list,
  menu,
  issues,
  profiles,
  draggingId,
  isFiltered,
  onOpenCard,
  onAddCard,
  onRename,
}: {
  list: BoardList;
  menu: React.ReactNode;
  issues: Issue[];
  profiles: Profile[];
  draggingId: string | null;
  isFiltered: boolean;
  onOpenCard: (id: string) => void;
  onAddCard: (title: string, listId: string) => Promise<boolean>;
  onRename: (name: string) => void;
}) {
  const { id, name } = list;
  // The drop area is the full board height, so short lists are easy to hit.
  const { setNodeRef: setListRef } = useDroppable({ id: `list-${id}`, data: { listId: id } });
  // The board reports drops on the cards area, so a long list scrolls while dragging.
  const { setNodeRef: setCardsRef, isOver } = useDroppable({ id: `cards-${id}`, data: { listId: id } });

  // While dragging, the other cards slide to their new place instead of jumping.
  const cardTops = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const isAnimated =
      draggingId !== null && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tops = new Map<string, number>();
    for (const card of getCardElements(id)) {
      const cardId = card.dataset.cardId!;
      const top = card.offsetTop;
      const lastTop = cardTops.current.get(cardId);
      if (isAnimated && cardId !== draggingId && lastTop !== undefined && lastTop !== top) {
        card.animate([{ transform: `translateY(${lastTop - top}px)` }, { transform: "none" }], {
          duration: 160,
          easing: "ease-out",
        });
      }
      tops.set(cardId, top);
    }
    cardTops.current = tops;
  });

  return (
    <section ref={setListRef} aria-label={name} className="flex h-full w-75 shrink-0 snap-start flex-col max-md:w-[80vw]">
      <div
        className={`flex min-h-0 flex-col rounded-xl p-2.5 transition-colors duration-150 ${
          isOver ? "bg-[#C6DAE0] ring-2 ring-[#F2B134]" : "bg-[#E6EDEF]"
        }`}
      >
        <div className="flex items-center gap-1 pb-1">
          <h2 className="min-w-0 text-base">
            <EditableName name={name} label="List name" className="hover:bg-[#D3E0E3]" onRename={onRename} />
          </h2>
          <span className="text-[#48626A]">{issues.length}</span>
          {menu}
        </div>

        <div className="-mx-1 min-h-2 overflow-y-auto px-1 py-0.5">
          <div ref={setCardsRef} id={`cards-${id}`} className="relative flex flex-col gap-2">
            {issues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} profiles={profiles} onOpen={onOpenCard} />
            ))}
            {issues.length === 0 && (
              <p className="px-1.5 py-3 text-[#48626A]">
                {isFiltered ? "No cards match." : "No cards yet. Add one or drop it here."}
              </p>
            )}
          </div>
        </div>

        <AddForm
          openText="+ Add a card"
          openLabel={`Add a card to ${name}`}
          openClassName="mt-1.5 px-2 text-[#2B4A52] hover:bg-[#D3E0E3]"
          inputLabel="Card title"
          placeholder="What needs doing?"
          submitText="Add card"
          onAdd={(title) => onAddCard(title, id)}
        />
      </div>
    </section>
  );
}
