import { AskAiProvider } from "@/components/AskAi";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <AskAiProvider>{children}</AskAiProvider>;
}
