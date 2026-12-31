import { notFound, redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import KanbanBoard from "@/components/KanbanBoard";
import { byPosition, describeLoadError, type Board, type Issue, type Profile } from "@/lib/board";

export default async function BoardPage({ params }: { params: Promise<{ boardId: string }> }) {
  const { boardId } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  // Columns are listed so the large embedding vectors stay on the server.
  const [boardsResult, issuesResult, profilesResult] = await Promise.all([
    supabase
      .from("boards")
      .select("id, name, color, lists (id, name, position, status)")
      .order("created_at"),
    supabase
      .from("issues")
      .select(
        "id, title, description, status, priority, type, assigned_to, position, due_date, label_colors, list_id, lists!inner (board_id), checklist_items (id, text, is_done, created_at), comments (id, content, created_at, profiles (email))"
      )
      .eq("lists.board_id", boardId)
      .order("position"),
    supabase.from("profiles").select("id, email"),
  ]);

  // The boards page explains what to do when boards can't be loaded.
  if (boardsResult.error) redirect("/dashboard");

  const boards = (boardsResult.data as Board[]).map((board) => ({
    ...board,
    lists: board.lists.sort(byPosition),
  }));
  const board = boards.find((item) => item.id === boardId);
  if (!board) notFound();

  return (
    <KanbanBoard
      key={board.id}
      savedBoard={board}
      otherBoards={boards.filter((item) => item !== board)}
      initialIssues={(issuesResult.data ?? []) as unknown as Issue[]}
      profiles={(profilesResult.data ?? []) as Profile[]}
      userId={auth.user.id}
      loadError={issuesResult.error && describeLoadError(issuesResult.error)}
    />
  );
}
