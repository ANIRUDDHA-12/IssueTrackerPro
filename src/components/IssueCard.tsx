"use client";

import { useDraggable } from "@dnd-kit/core";
import { useSyncExternalStore } from "react";
import {
  LABEL_COLORS,
  formatDueDate,
  getAvatar,
  getDueState,
  type Issue,
  type Profile,
} from "@/lib/board";

const TYPES: Record<string, { name: string; style: string }> = {
  BUG: { name: "Bug", style: "bg-[#FBDDD6] text-[#7F2114]" },
  FEATURE: { name: "Feature", style: "bg-[#D5E6F7] text-[#174A78]" },
  TASK: { name: "Task", style: "bg-[#E4E8DA] text-[#434E22]" },
};

const DUE_STYLES = {
  overdue: "rounded bg-[#A32A1C] px-2 py-0.5 font-semibold text-white",
  today: "rounded bg-[#F2B134] px-2 py-0.5 font-semibold text-[#12262B]",
  soon: "font-semibold text-[#12262B]",
};

const DUE_WORDS = { overdue: "Overdue,", today: "Due today,", soon: "Due" };

function getLocalToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${String(now.getDate()).padStart(2, "0")}`;
}

const noSubscription = () => () => {};

/** Today in the visitor's own time zone. Null on the server, which can't know it. */
export function useToday() {
  return useSyncExternalStore(noSubscription, getLocalToday, () => null);
}

export default function IssueCard({
  issue,
  profiles,
  onOpen,
}: {
  issue: Issue;
  profiles: Profile[];
  onOpen: (id: string) => void;
}) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: issue.id });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      data-card-id={issue.id}
      onClick={() => onOpen(issue.id)}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        onOpen(issue.id);
      }}
      className={`shrink-0 cursor-pointer touch-manipulation select-none rounded-lg shadow-sm transition-shadow hover:shadow-lg focus-visible:outline-3 focus-visible:outline-[#F2B134] ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      <CardFace issue={issue} profiles={profiles} />
    </div>
  );
}

export function CardTags({ issue }: { issue: Issue }) {
  const type = TYPES[issue.type] ?? TYPES.TASK;
  const isUrgent = issue.priority === "CRITICAL" || issue.priority === "HIGH";

  return (
    <div className="flex gap-1.5 text-[13px] font-semibold">
      <span className={`rounded px-2 py-0.5 ${type.style}`}>{type.name}</span>
      {isUrgent && (
        <span className="rounded bg-[#A32A1C] px-2 py-0.5 text-white">
          {issue.priority === "CRITICAL" ? "Critical" : "High"}
        </span>
      )}
    </div>
  );
}

export function CardFace({ issue, profiles }: { issue: Issue; profiles: Profile[] }) {
  const assignee = profiles.find((profile) => profile.id === issue.assigned_to);
  const avatar = assignee && getAvatar(assignee);
  const commentCount = issue.comments.length;
  const itemCount = issue.checklist_items.length;
  const doneCount = issue.checklist_items.filter((item) => item.is_done).length;
  const labels = LABEL_COLORS.filter((label) => issue.label_colors.includes(label.id));
  const today = useToday();
  const dueState = getDueState(issue, today);

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-white p-3 text-left text-[#12262B]">
      {labels.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {labels.map((label) => (
            <span
              key={label.id}
              title={`${label.name} label`}
              className="relative h-2 w-9 rounded-full"
              style={{ backgroundColor: label.color }}
            >
              <span className="sr-only">{label.name} label</span>
            </span>
          ))}
        </div>
      )}
      <CardTags issue={issue} />
      <p className="wrap-break-word text-base font-medium leading-snug">{issue.title}</p>
      {(issue.due_date || itemCount > 0 || commentCount > 0 || avatar) && (
        <div className="flex min-h-7 items-center justify-between gap-2 text-sm text-[#48626A]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {issue.due_date && (
              <span className={dueState ? DUE_STYLES[dueState] : ""}>
                {dueState ? DUE_WORDS[dueState] : "Due"} {formatDueDate(issue.due_date, today)}
              </span>
            )}
            {itemCount > 0 && (
              <span>
                {doneCount} of {itemCount} done
              </span>
            )}
            {commentCount > 0 && (
              <span>
                {commentCount} {commentCount === 1 ? "comment" : "comments"}
              </span>
            )}
          </div>
          {avatar && (
            <span
              title={assignee.email}
              className="grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: avatar.color }}
            >
              {avatar.initials}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
