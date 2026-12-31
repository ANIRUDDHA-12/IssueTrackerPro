export default function BoardsLoading() {
  return (
    <div className="min-h-dvh bg-[#E6EDEF]" aria-busy="true" aria-label="Loading your boards">
      <div className="h-16 bg-[#0D3A44]" />
      <div className="mx-auto grid max-w-6xl grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-5 px-6 pt-32">
        {[1, 2, 3].map((tile) => (
          <div key={tile} className="h-48 rounded-xl bg-slate-300 motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
