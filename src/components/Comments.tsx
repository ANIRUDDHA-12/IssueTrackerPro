"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { addComment } from "@/app/actions/comments";
import { getAvatar, type IssueComment, type Profile } from "@/lib/board";

export default function Comments({
  issueId,
  comments,
  profiles,
}: {
  issueId: string;
  comments: IssueComment[];
  profiles: Profile[];
}) {
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const oldestFirst = [...comments].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!draft.trim() || isSending) return;
    setIsSending(true);
    const result = await addComment(issueId, draft.trim()).catch(() => ({
      success: false,
      error: "Couldn't reach the server. Check your connection and try again.",
    }));
    setIsSending(false);
    // On failure the text stays, so nothing has to be typed again.
    if (result.success) setDraft("");
    else toast.error(`Comment not added. ${result.error}`);
  }

  return (
    <section>
      <h3 className="mb-3 text-lg font-bold">Comments</h3>
      {oldestFirst.length === 0 && <p className="mb-3 text-[#48626A]">No comments yet.</p>}
      <ul className="space-y-4">
        {oldestFirst.map((comment) => {
          const author = profiles.find((profile) => profile.email === comment.profiles?.email);
          const avatar = author && getAvatar(author);
          return (
            <li key={comment.id} className="flex gap-3">
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-bold text-white"
                style={{ backgroundColor: avatar?.color ?? "#48626A" }}
              >
                {avatar?.initials ?? "?"}
              </span>
              <div className="min-w-0">
                <p className="wrap-break-word font-semibold">
                  {comment.profiles?.email ?? "Unknown person"}{" "}
                  <span className="font-normal text-[#48626A]" suppressHydrationWarning>
                    {new Date(comment.created_at).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </p>
                <p className="whitespace-pre-wrap wrap-break-word">{comment.content}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap gap-2">
        <input
          aria-label="Write a comment"
          placeholder="Write a comment"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          readOnly={isSending}
          className="h-11 min-w-0 flex-[1_1_220px] rounded-lg border border-[#6B858C] px-3 placeholder:text-[#546E76]"
        />
        <button
          type="submit"
          disabled={isSending}
          className="h-11 cursor-pointer rounded-lg bg-[#17505C] px-4 font-semibold text-white hover:bg-[#0D3A44] disabled:opacity-70"
        >
          {isSending ? "Sending…" : "Comment"}
        </button>
      </form>
    </section>
  );
}
