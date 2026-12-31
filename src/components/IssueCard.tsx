"use client";

import { useDraggable } from "@dnd-kit/core";
import { getAvatar, type Issue, type Profile } from "@/lib/board";

const TYPES: Record<string, { name: string; style: string }> = {
  BUG: { name: "Bug", style: "bg-[#FBDDD6] text-[#7F2114]" },
  FEATURE: { name: "Feature", style: "bg-[#D5E6F7] text-[#174A78]" },
  TASK: { name: "Task", style: "bg-[#E4E8DA] text-[#434E22]" },
};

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

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-white p-3 text-left text-[#12262B]">
      <CardTags issue={issue} />
      <p className="wrap-break-word text-base font-medium leading-snug">{issue.title}</p>
      {(commentCount > 0 || avatar) && (
        <div className="flex min-h-7 items-center justify-between text-sm text-[#48626A]">
          <span>{commentCount > 0 && `${commentCount} ${commentCount === 1 ? "comment" : "comments"}`}</span>
          {avatar && (
            <span
              title={assignee.email}
              className="grid size-7 place-items-center rounded-full text-xs font-bold text-white"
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
