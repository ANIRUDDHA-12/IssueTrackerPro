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
  type DragEndEvent,
} from "@dnd-kit/core";
import toast from "react-hot-toast";
import { createIssue, deleteIssue, updateIssue, updateIssueAssignee } from "@/app/actions/issues";
import { LISTS, getBoardColor, saveBoardColor, type Issue, type Profile } from "@/lib/board";
import { createClient } from "@/utils/supabase/client";
import BoardHeader, { type QuickFilter } from "./BoardHeader";
import CardDialog from "./CardDialog";
import { CardFace } from "./IssueCard";
import KanbanColumn from "./KanbanColumn";

type Change = Partial<Pick<Issue, "status" | "assigned_to">>;
type PendingChange = { token: number; change: Change };
type ActionResult = { success: boolean; error?: string };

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
  const [colorId, setColorId] = useState(initialColorId);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<QuickFilter>("all");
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
        const fields = {
          id: row.id,
          title: row.title,
          description: row.description,
          status: row.status,
          priority: row.priority,
          type: row.type,
          assigned_to: row.assigned_to,
        };
        setIssues((all) =>
          all.some((issue) => issue.id === row.id)
            ? all.map((issue) => (issue.id === row.id ? { ...issue, ...fields } : issue))
            : [{ ...fields, comments: [] }, ...all]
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

  const currentIssues = issues.map((issue) => ({ ...issue, ...pending[issue.id]?.change }));
  const visibleIssues = currentIssues.filter(
    (issue) =>
      matchesSearch(issue, search) &&
      (filter === "all" ||
        (filter === "mine" && issue.assigned_to === userId) ||
        (filter === "bugs" && issue.type === "BUG"))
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

  function moveIssue(id: string, status: string) {
    if (currentIssues.find((issue) => issue.id === id)?.status === status) return;
    saveChange(id, { status }, () => updateIssue(id, status));
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setDraggingId(null);
    if (over) moveIssue(String(active.id), String(over.id));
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
          collisionDetection={pointerWithin}
          accessibility={{
            screenReaderInstructions: {
              draggable: "Press Enter to open this card. You can move it to another list from there.",
            },
          }}
          onDragStart={({ active }) => setDraggingId(String(active.id))}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setDraggingId(null)}
        >
          <main className="flex min-h-0 flex-1 gap-3.5 overflow-x-auto px-5 pb-5">
            {LISTS.map((list) => (
              <KanbanColumn
                key={list.id}
                id={list.id}
                name={list.name}
                issues={visibleIssues.filter((issue) => issue.status === list.id)}
                profiles={profiles}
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
          onStatusChange={(status) => moveIssue(openIssue.id, status)}
          onAssigneeChange={(assigneeId) =>
            saveChange(openIssue.id, { assigned_to: assigneeId }, () =>
              updateIssueAssignee(openIssue.id, assigneeId)
            )
          }
          onDelete={() => removeIssue(openIssue.id)}
        />
      )}
    </>
  );
}
