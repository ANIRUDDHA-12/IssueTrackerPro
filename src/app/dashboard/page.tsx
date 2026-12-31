import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Schibsted_Grotesk } from "next/font/google";
import { createClient } from "@/utils/supabase/server";
import KanbanBoard from "@/components/KanbanBoard";
import Chatbot from "@/components/ChatBot";
import { BOARD_COLOR_COOKIE, getBoardColor, type Issue, type Profile } from "@/lib/board";

const boardFont = Schibsted_Grotesk({ subsets: ["latin"] });

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  // Columns are listed so the large embedding vectors stay on the server.
  const [cookieStore, issuesResult, profilesResult] = await Promise.all([
    cookies(),
    supabase
      .from("issues")
      .select(
        "id, title, description, status, priority, type, assigned_to, comments (id, content, created_at, profiles (email))"
      )
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, email"),
  ]);

  return (
    <div className={boardFont.className}>
      <KanbanBoard
        initialIssues={(issuesResult.data ?? []) as unknown as Issue[]}
        profiles={(profilesResult.data ?? []) as Profile[]}
        userId={auth.user.id}
        initialColorId={getBoardColor(cookieStore.get(BOARD_COLOR_COOKIE)?.value).id}
        loadError={issuesResult.error?.message ?? null}
      />
      <Chatbot />
    </div>
  );
}
