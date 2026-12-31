import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { logoutUser } from "@/app/actions/auth";
import { AskAiButton, AskAiPanel } from "@/components/AskAi";
import BoardTiles from "@/components/BoardTiles";
import { byPosition, describeLoadError } from "@/lib/board";

type BoardRow = {
  id: string;
  name: string;
  color: string;
  lists: { id: string; position: number; issues: { count: number }[] }[];
};

export default async function BoardsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  // A link to a card doesn't have to say which board the card is on.
  const cardId = (await searchParams).selectedIssue;
  if (typeof cardId === "string") {
    const { data: card } = await supabase
      .from("issues")
      .select("id, lists (board_id)")
      .eq("id", cardId)
      .maybeSingle<{ id: string; lists: { board_id: string } }>();
    if (card) redirect(`/dashboard/${card.lists.board_id}?selectedIssue=${card.id}`);
  }

  const { data, error } = await supabase
    .from("boards")
    .select("id, name, color, lists (id, position, issues (count))")
    .order("created_at");

  const boards = ((data ?? []) as unknown as BoardRow[]).map(({ lists, ...board }) => ({
    ...board,
    cardCounts: lists.sort(byPosition).map((list) => list.issues[0]?.count ?? 0),
  }));

  return (
    <div className="flex h-dvh flex-col bg-[#E6EDEF] text-[#12262B]">
      <header className="flex items-center gap-2 bg-[#0D3A44] px-4 py-2.5 text-white md:px-6">
        <p className="mr-auto text-lg font-bold">IssueTracker Pro</p>
        <AskAiButton className="border border-white/50 px-3.5 hover:bg-white/15" />
        <form
          action={async () => {
            "use server";
            await logoutUser();
          }}
        >
          <button className="h-11 cursor-pointer rounded-lg px-3 font-semibold hover:bg-white/15">Log out</button>
        </form>
      </header>
      <div className="flex min-h-0 flex-1 md:gap-3">
        <main className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
            <h1 className="mb-6 text-[32px] font-bold leading-tight">Your boards</h1>
            {error ? (
              <p role="alert" className="rounded-lg bg-white p-4 text-[#A32A1C]">
                The boards couldn&apos;t be loaded. {describeLoadError(error)}
              </p>
            ) : (
              <BoardTiles boards={boards} />
            )}
          </div>
        </main>
        <AskAiPanel />
      </div>
    </div>
  );
}
