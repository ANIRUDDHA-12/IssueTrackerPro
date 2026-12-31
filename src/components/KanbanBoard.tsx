"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
} from "@dnd-kit/core";
import toast from "react-hot-toast";
import {
  createIssue,
  deleteIssue,
  updateIssue,
  updateIssueAssignee,
  updateIssueText,
} from "@/app/actions/issues";
import {
  LISTS,
  byPosition,
  getBoardColor,
  getDueState,
  getPositionsForMove,
  saveBoardColor,
  type Issue,
  type Profile,
} from "@/lib/board";
import { createClient } from "@/utils/supabase/client";
import BoardHeader, { type QuickFilter } from "./BoardHeader";
import CardDialog from "./CardDialog";
import { CardFace, useToday } from "./IssueCard";
import KanbanColumn, { getDropIndex } from "./KanbanColumn";

type Change = Partial<
  Pick<Issue, "status" | "assigned_to" | "position" | "due_date" | "label_colors">
>;
type PendingChange = { token: number; change: Change };
type DropTarget = { listId: string; index: number };
type ActionResult = { success: boolean; error?: string };

// Finds the list under the pointer and passes the pointer's height along with it.
const findList: CollisionDetection = (args) => {
  const list = pointerWithin({
    ...args,
    droppableContainers: args.droppableContainers.filter(({ id }) => String(id).startsWith("list-")),
  })[0];
  if (!list) return [];
  const listId = list.data?.droppableContainer.data.current.listId;
  return [{ id: `cards-${listId}`, data: { pointerY: args.pointerCoordinates?.y } }];
};

function matchesSearch(issue: Issue, search: string) {
  const text = `${issue.title} ${issue.description ?? ""}`.toLowerCase();
  return text.includes(search.trim().toLowerCase());
}

export default function KanbanBoard({
  initialIssues,
  profiles,
  userId,
  initialColorId,
  loadError,
}: {
  initialIssues: Issue[];
  profiles: Profile[];
  userId: string;
  initialColorId: string;
  loadError: string | null;
}) {
  const [issues, setIssues] = useState(initialIssues);
  const [lastInitial, setLastInitial] = useState(initialIssues);
  // Unsaved changes sit on top of the saved cards, so a failed save undoes itself.
  const [pending, setPending] = useState<Record<string, PendingChange>>({});
  const nextToken = useRef(0);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  // Where the dragged card would land. Null means it goes back to its old place.
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const [colorId, setColorId] = useState(initialColorId);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<QuickFilter>("all");
  const today = useToday();
  const openId = useSearchParams().get("selectedIssue");

  // Take fresh data whenever the server sends a new page.
  if (initialIssues !== lastInitial) {
    setLastInitial(initialIssues);
    setIssues(initialIssues);
  }

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    const channel = supabase
      .channel("issues-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "issues" }, (payload) => {
        if (payload.eventType === "DELETE") {
          setIssues((all) => all.filter((issue) => issue.id !== payload.old.id));
          return;
        }
        const row = payload.new;
        const fields: Omit<Issue, "comments" | "checklist_items"> = {
          id: row.id,
          title: row.title,
          description: row.description,
          status: row.status,
          priority: row.priority,
          type: row.type,
          assigned_to: row.assigned_to,
          position: row.position,
          due_date: row.due_date,
          label_colors: row.label_colors,
        };
        // Long text that didn't change is left out of the message, so keep what we have.
        const changed = Object.fromEntries(
          Object.entries(fields).filter(([, value]) => value !== undefined)
        );
        setIssues((all) =>
          all.some((issue) => issue.id === row.id)
            ? all.map((issue) => (issue.id === row.id ? { ...issue, ...changed } : issue))
            : [{ ...fields, comments: [], checklist_items: [] }, ...all]
        );
      });

    // Load the login session first, otherwise the channel joins as a guest.
    supabase.realtime.setAuth().then(() => {
      if (!cancelled) channel.subscribe();
    });

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, []);

  const sensors = useSensors(
    // A small movement starts a drag, so plain clicks still open the card.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } })
  );

  const currentIssues = issues
    .map((issue) => ({ ...issue, ...pending[issue.id]?.change }))
    .sort(byPosition);
  const visibleIssues = currentIssues.filter(
    (issue) =>
      matchesSearch(issue, search) &&
      (filter === "all" ||
        (filter === "mine" && issue.assigned_to === userId) ||
        (filter === "bugs" && issue.type === "BUG") ||
        (filter === "due" && getDueState(issue, today) !== null))
  );
  const openIssue = currentIssues.find((issue) => issue.id === openId);
  const draggingIssue = currentIssues.find((issue) => issue.id === draggingId);
  const color = getBoardColor(colorId);

  async function saveChange(id: string, change: Change, save: () => Promise<ActionResult>) {
    const token = ++nextToken.current;
    setPending((all) => ({ ...all, [id]: { token, change: { ...all[id]?.change, ...change } } }));

    const result = await save().catch(() => ({
      success: false,
      error: "Couldn't reach the server. Check your connection and try again.",
    }));

    if (result.success) {
      setIssues((all) => all.map((issue) => (issue.id === id ? { ...issue, ...change } : issue)));
    } else {
      toast.error(`Change not saved. ${result.error}`);
    }
    setPending((all) => {
      if (all[id]?.token !== token) return all;
      const rest = { ...all };
      delete rest[id];
      return rest;
    });
  }

  /** Puts a card at `index` among the cards shown in a list. */
  function moveIssue(id: string, status: string, index: number) {
    const issue = currentIssues.find((item) => item.id === id);
    if (!issue) return;
    const isSameList = issue.status === status;
    const shown = visibleIssues.filter((item) => item.status === status);
    if (isSameList && shown.findIndex((item) => item.id === id) === index) return;

    // A filter can hide cards, so find the place in the full list.
    const cards = currentIssues.filter((item) => item.status === status && item.id !== id);
    const cardAbove = shown.filter((item) => item.id !== id)[index - 1];
    const fullIndex = cardAbove ? cards.findIndex((item) => item.id === cardAbove.id) + 1 : 0;

    for (const move of getPositionsForMove(id, cards, fullIndex)) {
      const change: Change = { position: move.position };
      if (move.id === id && !isSameList) change.status = status;
      saveChange(move.id, change, () => updateIssue(move.id, change));
    }
  }

  function getDropTarget({ active, over, collisions }: DragMoveEvent | DragEndEvent) {
    const listId = over?.data.current?.listId;
    const pointerY = collisions?.[0]?.data?.pointerY;
    if (listId === undefined || pointerY === undefined) return null;
    return { listId, index: getDropIndex(listId, pointerY, String(active.id)) };
  }

  function handleDragMove(event: DragMoveEvent) {
    const target = getDropTarget(event);
    setDropTarget((last) =>
      last?.listId === target?.listId && last?.index === target?.index ? last : target
    );
  }

  function handleDragEnd(event: DragEndEvent) {
    // Read the final pointer position: after a quick flick the board may be a step behind.
    const target = getDropTarget(event);
    if (target) moveIssue(String(event.active.id), target.listId, target.index);
    stopDragging();
  }

  function stopDragging() {
    setDraggingId(null);
    setDropTarget(null);
  }

  function getListCards(listId: string) {
    const cards = visibleIssues.filter((issue) => issue.status === listId);
    if (!draggingIssue || !dropTarget) return cards;
    // While dragging, show the card where it would land.
    const others = cards.filter((issue) => issue.id !== draggingId);
    return dropTarget.listId === listId
      ? [...others.slice(0, dropTarget.index), draggingIssue, ...others.slice(dropTarget.index)]
      : others;
  }

  function setOpenCard(id: string | null) {
    const params = new URLSearchParams(window.location.search);
    if (id) params.set("selectedIssue", id);
    else params.delete("selectedIssue");
    const query = params.toString();
    window.history.pushState(null, "", query ? `?${query}` : window.location.pathname);
  }

  async function addCard(title: string, status: string) {
    const formData = new FormData();
    formData.set("title", title);
    formData.set("status", status);
    const result = await createIssue(formData).catch(() => ({
      success: false,
      error: "Couldn't reach the server. Check your connection and try again.",
    }));
    if (!result.success) toast.error(`Card not added. ${result.error}`);
    return result.success;
  }

  async function saveText(id: string, change: { title?: string; description?: string }) {
    const result = await updateIssueText(id, change).catch(() => ({
      success: false,
      error: "Couldn't reach the server. Check your connection and try again.",
    }));
    if (result.success) {
      setIssues((all) => all.map((issue) => (issue.id === id ? { ...issue, ...change } : issue)));
    } else {
      toast.error(`Change not saved. ${result.error}`);
    }
    return result.success;
  }

  async function removeIssue(id: string) {
    const result = await deleteIssue(id);
    if (!result.success) {
      toast.error(`Card not deleted. ${result.error}`);
      return;
    }
    setIssues((all) => all.filter((issue) => issue.id !== id));
    setOpenCard(null);
    toast.success("Card deleted");
  }

  return (
    <>
      <div
        inert={Boolean(openIssue)}
        className="flex h-dvh flex-col text-[15px] text-[#12262B] transition-colors duration-300 motion-reduce:transition-none"
        style={{ backgroundColor: color.board }}
      >
        <BoardHeader
          color={color}
          onColorChange={(id) => {
            setColorId(id);
            saveBoardColor(id);
          }}
          search={search}
          onSearchChange={setSearch}
          filter={filter}
          onFilterChange={setFilter}
          cardCount={visibleIssues.length}
          onOpenCard={setOpenCard}
        />

        {loadError && (
          <p role="alert" className="mx-5 mb-3 rounded-lg bg-white p-4 text-[#A32A1C]">
            The cards couldn&apos;t be loaded. {loadError}
          </p>
        )}

        <DndContext
          id="board"
          sensors={sensors}
          collisionDetection={findList}
          accessibility={{
            screenReaderInstructions: {
              draggable: "Press Enter to open this card. You can move it to another list from there.",
            },
          }}
          onDragStart={({ active }) => setDraggingId(String(active.id))}
          onDragMove={handleDragMove}
          onDragEnd={handleDragEnd}
          onDragCancel={stopDragging}
        >
          <main className="flex min-h-0 flex-1 gap-3.5 overflow-x-auto px-5 pb-5">
            {LISTS.map((list) => (
              <KanbanColumn
                key={list.id}
                id={list.id}
                name={list.name}
                issues={getListCards(list.id)}
                profiles={profiles}
                draggingId={draggingId}
                isFiltered={filter !== "all" || search.trim() !== ""}
                onOpenCard={setOpenCard}
                onAddCard={addCard}
              />
            ))}
          </main>
          <DragOverlay dropAnimation={null}>
            {draggingIssue && (
              <div className="rotate-3 cursor-grabbing rounded-lg shadow-2xl motion-reduce:rotate-0">
                <CardFace issue={draggingIssue} profiles={profiles} />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      </div>

      {openIssue && (
        <CardDialog
          key={openIssue.id}
          issue={openIssue}
          profiles={profiles}
          onClose={() => setOpenCard(null)}
          onSaveText={(change) => saveText(openIssue.id, change)}
          onStatusChange={(status) => moveIssue(openIssue.id, status, 0)}
          onAssigneeChange={(assigneeId) =>
            saveChange(openIssue.id, { assigned_to: assigneeId }, () =>
              updateIssueAssignee(openIssue.id, assigneeId)
            )
          }
          onDetailsChange={(change) =>
            saveChange(openIssue.id, change, () => updateIssue(openIssue.id, change))
          }
          onChecklistChange={(update) =>
            setIssues((all) =>
              all.map((issue) =>
                issue.id === openIssue.id
                  ? { ...issue, checklist_items: update(issue.checklist_items) }
                  : issue
              )
            )
          }
          onDelete={() => removeIssue(openIssue.id)}
        />
      )}
    </>
  );
}
