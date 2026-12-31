import Link from "next/link";

export default function BoardNotFound() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-4 bg-[#E6EDEF] p-6 text-center text-[#12262B]">
      <h1 className="text-2xl font-bold">This board doesn&apos;t exist</h1>
      <p>The link may be wrong, or someone deleted the board.</p>
      <Link
        href="/dashboard"
        className="flex h-11 items-center rounded-lg bg-[#17505C] px-4 font-semibold text-white hover:bg-[#0D3A44]"
      >
        Go to your boards
      </Link>
    </main>
  );
}
