"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useEffect, useRef, useState } from "react";
import { askAboutCards, type AiAnswer } from "@/app/actions/ai";
import { callServer } from "@/lib/board";

// `reply` is missing while the answer is on its way.
type Turn = { id: number; question: string; reply?: AiAnswer };

type AskAi = {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  turns: Turn[];
  isWaiting: boolean;
  ask: (question: string) => void;
};

const IDEAS = ["Is anyone having trouble logging in?", "Does anything look wrong on phones?"];

const AskAiContext = createContext<AskAi | null>(null);

function useAskAi() {
  const askAi = use(AskAiContext);
  if (!askAi) throw new Error("Ask AI only works inside AskAiProvider.");
  return askAi;
}

/** Keeps the conversation while people move between boards. */
export function AskAiProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const isWaiting = turns.some((turn) => !turn.reply);

  async function ask(question: string) {
    const id = turns.length;
    setTurns((all) => [...all, { id, question }]);
    const reply = await callServer(() => askAboutCards(question));
    setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, reply } : turn)));
  }

  return <AskAiContext value={{ isOpen, setIsOpen, turns, isWaiting, ask }}>{children}</AskAiContext>;
}

export function AskAiButton({ className }: { className: string }) {
  const { isOpen, setIsOpen } = useAskAi();
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={() => setIsOpen(!isOpen)}
      className={`h-11 cursor-pointer rounded-lg font-semibold ${className}`}
    >
      Ask AI
    </button>
  );
}

/** Sits beside the page on wide screens and covers it on phones. */
export function AskAiPanel({ onOpenCard }: { onOpenCard?: (id: string) => void }) {
  const { isOpen, setIsOpen, turns, isWaiting, ask } = useAskAi();
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const talkRef = useRef<HTMLDivElement>(null);

  // Keep the newest question and its answer in view.
  useEffect(() => {
    talkRef.current?.lastElementChild?.scrollIntoView({ block: "nearest" });
  }, [turns, isOpen]);

  if (!isOpen) return null;

  function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const question = draft.trim();
    if (!question || isWaiting) return;
    setDraft("");
    ask(question);
  }

  function openCard(id: string) {
    if (onOpenCard) onOpenCard(id);
    else router.push(`/dashboard?selectedIssue=${id}`);
  }

  return (
    <aside
      aria-label="Ask AI"
      onKeyDown={(e) => e.key === "Escape" && setIsOpen(false)}
      className="ask-ai flex min-h-0 flex-col bg-white text-[15px] text-[#12262B] max-md:fixed max-md:inset-0 max-md:z-40 md:mb-3 md:mr-3 md:w-95 md:max-w-[45%] md:shrink-0 md:rounded-xl"
    >
      <div className="flex items-center justify-between border-b border-[#C3D5D9] py-2 pl-4 pr-2 max-md:bg-[#0D3A44] max-md:text-white">
        <h2 className="text-lg font-bold">Ask AI</h2>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="h-11 cursor-pointer rounded-lg px-3 font-semibold hover:bg-[#E6EDEF] max-md:hover:bg-white/15"
        >
          Close
        </button>
      </div>

      <div ref={talkRef} aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
        {turns.map(({ id, question, reply }) => (
          <div key={id} className="flex flex-col gap-2.5">
            <p className="max-w-[85%] self-end wrap-anywhere rounded-lg bg-[#17505C] px-3.5 py-2.5 text-white">
              {question}
            </p>
            {!reply && <p className="text-[#48626A] motion-safe:animate-pulse">Looking through your cards…</p>}
            {reply && !reply.success && <p className="text-[#A32A1C]">{reply.error}</p>}
            {reply?.success && (
              <>
                <p className="whitespace-pre-wrap wrap-anywhere">{reply.answer}</p>
                {reply.cards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => openCard(card.id)}
                    className="cursor-pointer rounded-lg border border-[#C3D5D9] px-3 py-2.5 text-left hover:bg-[#E6EDEF]"
                  >
                    <span className="block wrap-anywhere font-semibold">{card.title}</span>
                    <span className="block text-sm text-[#48626A]">{card.place}</span>
                  </button>
                ))}
              </>
            )}
          </div>
        ))}
        {turns.length === 0 && (
          <div className="flex flex-col items-start gap-2">
            <p className="mb-1">Ask about your cards in your own words. For example:</p>
            {IDEAS.map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => ask(idea)}
                className="min-h-11 cursor-pointer rounded-lg border border-[#6B858C] px-3.5 py-1.5 text-left font-semibold text-[#17505C] hover:bg-[#E6EDEF]"
              >
                {idea}
              </button>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-wrap gap-2 border-t border-[#C3D5D9] px-4 py-3">
        <input
          autoFocus
          aria-label="Ask about your cards"
          placeholder="Ask about your cards"
          maxLength={500}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-lg border border-[#6B858C] px-3 placeholder:text-[#546E76] focus:outline-2 focus:outline-[#17505C]"
        />
        <button
          type="submit"
          disabled={isWaiting}
          className="h-11 cursor-pointer rounded-lg bg-[#17505C] px-4 font-semibold text-white hover:bg-[#0D3A44] disabled:cursor-wait disabled:opacity-60"
        >
          Ask
        </button>
        <p className="w-full text-sm text-[#48626A]">Answers use the closest five cards from all boards.</p>
      </form>
    </aside>
  );
}
