import HomeHero from "@/components/HomeHero";

export default function HomePage() {
  return (
    <div className="flex-1 bg-white text-[#12262B]">
      <HomeHero />
      <section className="mx-auto grid max-w-[1320px] gap-x-16 gap-y-10 px-5 py-14 md:grid-cols-2 md:px-8 md:py-16">
        <div>
          <h2 className="text-[26px] font-bold leading-tight">Catch the same bug before it&apos;s added twice</h2>
          <p className="mb-5 mt-2 max-w-[52ch] text-[#48626A]">
            While you write a card, you see existing cards that mean the same thing, even in different words.
          </p>
          <div className="rounded-lg bg-[#FFF3D6] p-4">
            <p className="mb-1 font-bold">This may already be on a board</p>
            <p>Password reset email arrives twice</p>
          </div>
        </div>
        <div>
          <h2 className="text-[26px] font-bold leading-tight">Ask what&apos;s going on</h2>
          <p className="mb-5 mt-2 max-w-[52ch] text-[#48626A]">
            Ask in your own words. The answer comes from your cards and links to them.
          </p>
          <div className="rounded-lg bg-[#E6EDEF] p-4">
            <p className="mb-1 font-bold">Is anyone having trouble logging in?</p>
            <p>Yes. &quot;Login button does nothing on Safari&quot; is in progress.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
