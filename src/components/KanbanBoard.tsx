"use client";

import { startTransition, useEffect, useEffectEvent, useOptimistic, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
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
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import toast from "react-hot-toast";
import { addList, deleteBoard, deleteList, updateBoard, updateList } from "@/app/actions/boards";
import {
  createIssue,
  deleteIssue,
  updateIssue,
  updateIssueAssignee,
  updateIssueText,
} from "@/app/actions/issues";
import {
  NAME_MAX_LENGTH,
  byPosition,
  callServer,
  getBoardColor,
  getDueState,
  getPositionsForMove,
  getTopPosition,
  type Board,
  type BoardList,
  type Issue,
  type Profile,
} from "@/lib/board";
import { createClient } from "@/utils/supabase/client";
import AddForm from "./AddForm";
import { AskAiButton, AskAiPanel } from "./AskAi";
import BoardHeader, { type QuickFilter } from "./BoardHeader";
import CardDialog from "./CardDialog";
import CreateIssueModal from "./CreateIssueModal";
import { CardFace, useToday } from "./IssueCard";
import KanbanColumn, { getDropIndex } from "./KanbanColumn";
import ListMenu from "./ListMenu";

type Change = Partial<
  Pick<Issue, "list_id" | "status" | "assigned_to" | "position" | "due_date" | "label_colors">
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
  savedBoard,
  otherBoards,
  initialIssues,
  profiles,
  userId,
  loadError,
}: {
  savedBoard: Board;
  otherBoards: Board[];
  initialIssues: Issue[];
  profiles: Profile[];
  userId: string;
  loadError: string | null;
}) {
  const router = useRouter();
  // Shows a change at once. When saving ends, the board goes back to what the server sent.
  const [board, changeBoard] = useOptimistic(
    savedBoard,
    (current, update: (board: Board) => Board) => update(current)
  );
  const { lists } = board;
  const [issues, setIssues] = useState(initialIssues);
  const [lastInitial, setLastInitial] = useState(initialIssues);
  // Unsaved changes sit on top of the saved cards, so a failed save undoes itself.
  const [pending, setPending] = useState<Record<string, PendingChange>>({});
  const nextToken = useRef(0);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  // Where the dragged card would land. Null means it goes back to its old place.
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);
  const [search, setSearch] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [filter, setFilter] = useState<QuickFilter>("all");
  const today = useToday();
  const openId = useSearchParams().get("selectedIssue");

  // Take fresh data whenever the server sends a new page.
  if (initialIssues !== lastInitial) {
    setLastInitial(initialIssues);
    setIssues(initialIssues);
  }

  const handleCardEvent = useEffectEvent((payload: RealtimePostgresChangesPayload<Issue>) => {
    if (payload.eventType === "DELETE") {
      setIssues((all) => all.filter((issue) => issue.id !== payload.old.id));
      return;
    }
    const row = payload.new;
    const isKnown = issues.some((issue) => issue.id === row.id);
    if (!isKnown && !lists.some((list) => list.id === row.list_id)) return;
    if (!isKnown && payload.eventType === "UPDATE") {
      // It came from another board, so its comments and checklist have to be loaded too.
      router.refresh();
      return;
    }
    const fields: Omit<Issue, "comments" | "checklist_items"> = {
      id: row.id,
      title: row.title,
      description: row.description,
      list_id: row.list_id,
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

  // Boards and lists change rarely, so the page simply loads again.
  const handleBoardEvent = useEffectEvent(() => router.refresh());

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    const channel = supabase
      .channel("issues-sync")
      .on<Issue>("postgres_changes", { event: "*", schema: "public", table: "issues" }, (payload) =>
        handleCardEvent(payload)
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "lists" }, () => handleBoardEvent())
      .on("postgres_changes", { event: "*", schema: "public", table: "boards" }, () => handleBoardEvent());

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
    // A card that moved to another board leaves this one.
    .filter((issue) => lists.some((list) => list.id === issue.list_id))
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

  async function saveChange(id: string, change: Change, save: () => Promise<ActionResult>) {
    const token = ++nextToken.current;
    setPending((all) => ({ ...all, [id]: { token, change: { ...all[id]?.change, ...change } } }));

    const result = await callServer(save);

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

  function saveBoard(update: (board: Board) => Board, save: () => Promise<ActionResult>) {
    startTransition(async () => {
      changeBoard(update);
      const result = await callServer(save);
      if (!result.success) toast.error(`Change not saved. ${result.error}`);
    });
  }

  function changeList(id: string, change: Partial<Omit<BoardList, "id">>) {
    saveBoard(
      (current) => ({
        ...current,
        lists: current.lists
          .map((list) => (list.id === id ? { ...list, ...change } : list))
          .sort(byPosition),
      }),
      () => updateList(id, change)
    );
  }

  function moveList(id: string, index: number) {
    const others = lists.filter((list) => list.id !== id);
    for (const move of getPositionsForMove(id, others, index)) {
      changeList(move.id, { position: move.position });
    }
  }

  function removeList(list: BoardList) {
    if (!window.confirm(`Delete the list "${list.name}"?`)) return;
    saveBoard(
      (current) => ({ ...current, lists: current.lists.filter((item) => item.id !== list.id) }),
      () => deleteList(list.id)
    );
  }

  async function createList(name: string) {
    const position = (lists.at(-1)?.position ?? 0) + 1;
    const result = await callServer(() => addList(board.id, name, position));
    if (!result.success) toast.error(`List not added. ${result.error}`);
    return result.success;
  }

  async function removeBoard() {
    if (!window.confirm(`Delete the board "${board.name}" for everyone? This can't be undone.`)) return;
    const result = await callServer(() => deleteBoard(board.id));
    if (result.success) router.push("/dashboard");
    else toast.error(`Board not deleted. ${result.error}`);
  }

  /** Puts a card at `index` among the cards shown in a list. */
  function moveIssue(id: string, listId: string, index: number) {
    const issue = currentIssues.find((item) => item.id === id);
    const list = lists.find((item) => item.id === listId);
    if (!issue || !list) return;
    const isSameList = issue.list_id === listId;
    const shown = visibleIssues.filter((item) => item.list_id === listId);
    if (isSameList && shown.findIndex((item) => item.id === id) === index) return;

    // A filter can hide cards, so find the place in the full list.
    const cards = currentIssues.filter((item) => item.list_id === listId && item.id !== id);
    const cardAbove = shown.filter((item) => item.id !== id)[index - 1];
    const fullIndex = cardAbove ? cards.findIndex((item) => item.id === cardAbove.id) + 1 : 0;

    for (const move of getPositionsForMove(id, cards, fullIndex)) {
      const change: Change = { position: move.position };
      if (move.id === id && !isSameList) change.list_id = listId;
      // The database sets the status by itself. Here it keeps the due date label right.
      const shownChange = change.list_id ? { ...change, status: list.status } : change;
      saveChange(move.id, shownChange, () => updateIssue(move.id, change));
    }
  }

  function changeCardList(id: string, listId: string) {
    const target = otherBoards.find((item) => item.lists.some((list) => list.id === listId));
    if (!target) {
      moveIssue(id, listId, 0);
      return;
    }
    const change = { list_id: listId, position: getTopPosition() };
    setOpenCard(null);
    saveChange(id, change, async () => {
      const result = await updateIssue(id, change);
      if (result.success) toast.success(`Card moved to ${target.name}`);
      return result;
    });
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
    const cards = visibleIssues.filter((issue) => issue.list_id === listId);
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

  /** The search button on phones. */
  function toggleSearch() {
    if (isSearchOpen) {
      setSearch("");
      setIsSearchOpen(false);
      return;
    }
    // Phones only open the keyboard when the field gets focus during the tap itself.
    flushSync(() => setIsSearchOpen(true));
    document.getElementById("card-search")?.focus();
  }

  /** Search results and AI answers can point to any board. */
  function openSearchResult(id: string) {
    if (currentIssues.some((issue) => issue.id === id)) setOpenCard(id);
    else router.push(`/dashboard?selectedIssue=${id}`);
  }

  async function addCard(title: string, listId: string) {
    const formData = new FormData();
    formData.set("title", title);
    formData.set("list_id", listId);
    const result = await callServer(() => createIssue(formData));
    if (!result.success) toast.error(`Card not added. ${result.error}`);
    return result.success;
  }

  async function saveText(id: string, change: { title?: string; description?: string }) {
    const result = await callServer(() => updateIssueText(id, change));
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
        style={{ backgroundColor: getBoardColor(board.color).board }}
      >
        <BoardHeader
          board={board}
          onRename={(name) =>
            saveBoard((current) => ({ ...current, name }), () => updateBoard(board.id, { name }))
          }
          onColorChange={(color) =>
            saveBoard((current) => ({ ...current, color }), () => updateBoard(board.id, { color }))
          }
          onDelete={currentIssues.length === 0 && !loadError ? removeBoard : undefined}
          search={search}
          onSearchChange={setSearch}
          isSearchOpen={isSearchOpen}
          filter={filter}
          onFilterChange={setFilter}
          cardCount={visibleIssues.length}
          onOpenCard={openSearchResult}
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
          <div className="flex min-h-0 flex-1 md:gap-3">
            {/* Snapping would fight the sideways scrolling that happens while dragging. */}
            <main
              className={`flex min-w-0 flex-1 gap-3 overflow-x-auto px-4 py-4 md:gap-3.5 md:px-5 md:pb-5 md:pt-0 ${
                draggingId ? "" : "max-md:snap-x max-md:snap-mandatory max-md:scroll-px-4"
              }`}
            >
              {lists.map((list, i) => (
                <KanbanColumn
                  key={list.id}
                  list={list}
                  menu={
                    <ListMenu
                      listName={list.name}
                      isDoneList={list.status === "DONE"}
                      isEmpty={!currentIssues.some((issue) => issue.list_id === list.id)}
                      onMoveLeft={i > 0 ? () => moveList(list.id, i - 1) : undefined}
                      onMoveRight={i < lists.length - 1 ? () => moveList(list.id, i + 1) : undefined}
                      onToggleDone={() =>
                        changeList(list.id, { status: list.status === "DONE" ? "OPEN" : "DONE" })
                      }
                      onDelete={() => removeList(list)}
                    />
                  }
                  issues={getListCards(list.id)}
                  profiles={profiles}
                  draggingId={draggingId}
                  isFiltered={filter !== "all" || search.trim() !== ""}
                  onOpenCard={setOpenCard}
                  onAddCard={addCard}
                  onRename={(name) => changeList(list.id, { name })}
                />
              ))}
              <div className="flex w-75 shrink-0 snap-start flex-col self-start rounded-xl max-md:w-[80vw] has-[form]:bg-[#E6EDEF] has-[form]:p-2.5 has-[form]:pt-0.5">
                <AddForm
                  openText={lists.length === 0 ? "+ Add a list" : "+ Add another list"}
                  openClassName="bg-white/15 px-4 text-white hover:bg-white/25"
                  inputLabel="List name"
                  placeholder="Name this list"
                  maxLength={NAME_MAX_LENGTH}
                  submitText="Add list"
                  onAdd={createList}
                />
              </div>
            </main>
            <AskAiPanel onOpenCard={openSearchResult} />
          </div>
          <DragOverlay dropAnimation={null}>
            {draggingIssue && (
              <div className="rotate-3 cursor-grabbing rounded-lg shadow-2xl motion-reduce:rotate-0">
                <CardFace issue={draggingIssue} profiles={profiles} />
              </div>
            )}
          </DragOverlay>
        </DndContext>

        <nav
          aria-label="Board actions"
          className="grid grid-cols-3 gap-2 px-3 py-2 text-white transition-colors duration-300 motion-reduce:transition-none md:hidden"
          style={{ backgroundColor: getBoardColor(board.color).bar }}
        >
          <button
            type="button"
            aria-expanded={isSearchOpen}
            onClick={toggleSearch}
            className="h-11 cursor-pointer rounded-lg font-semibold hover:bg-white/15"
          >
            {isSearchOpen ? "End search" : "Search"}
          </button>
          {lists.length > 0 ? <CreateIssueModal listId={lists[0].id} buttonText="Add card" /> : <span />}
          <AskAiButton className="hover:bg-white/15" />
        </nav>
      </div>

      {openIssue && (
        <CardDialog
          key={openIssue.id}
          issue={openIssue}
          boards={[board, ...otherBoards]}
          profiles={profiles}
          onClose={() => setOpenCard(null)}
          onSaveText={(change) => saveText(openIssue.id, change)}
          onListChange={(listId) => changeCardList(openIssue.id, listId)}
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
