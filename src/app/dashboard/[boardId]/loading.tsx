export default function DashboardLoading() {
  return (
    <div className="flex h-dvh flex-col bg-slate-500" aria-busy="true" aria-label="Loading board">
      <div className="h-16 bg-slate-700" />
      <div className="flex gap-3.5 overflow-hidden px-5 pt-20">
        {[3, 2, 2, 3].map((cards, i) => (
          <div key={i} className="w-75 shrink-0 space-y-2 rounded-xl bg-[#E6EDEF] p-2.5">
            <div className="h-6 w-24 rounded bg-slate-300 motion-safe:animate-pulse" />
            {Array.from({ length: cards }, (_, j) => (
              <div key={j} className="h-24 rounded-lg bg-white motion-safe:animate-pulse" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
