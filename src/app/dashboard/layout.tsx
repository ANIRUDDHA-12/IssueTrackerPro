import { Schibsted_Grotesk } from "next/font/google";
import Chatbot from "@/components/ChatBot";

const boardFont = Schibsted_Grotesk({ subsets: ["latin"] });

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={boardFont.className}>
      {children}
      <Chatbot />
    </div>
  );
}
