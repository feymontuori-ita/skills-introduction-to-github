"use client";
import { useEffect, useState } from "react";
import { CommitmentCard } from "@/components/commitment-card";
import { EvidenceStrip } from "@/components/evidence-strip";
import { MorningPage } from "@/components/morning-page";
import { TabBar } from "@/components/tab-bar";
import { TodayHeader } from "@/components/today-header";
import { useStore } from "@/lib/store";

export function TodayScreen() {
  const commitments = useStore((s) => s.commitments);
  const [kept, setKept] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Re-render every 30s so "In 12 min" / "Was due" stay honest.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!kept) return;
    const t = setTimeout(() => setKept(null), 2600);
    return () => clearTimeout(t);
  }, [kept]);

  // Overdue first (oldest first), then upcoming. Max 3.
  const open = commitments
    .filter((c) => c.status === "open" || c.status === "started")
    .sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at))
    .slice(0, 3);
  void now;

  return (
    <>
      <MorningPage />
      <main className="screen pb-28">
        <TodayHeader />

        <a
          href="/reset"
          className="mt-10 flex min-h-36 flex-col justify-end rounded-[2rem] bg-brand-bg p-7 text-brand-ink active:bg-brand-pressed"
        >
          <span className="font-serif text-4xl leading-tight">What&apos;s on your mind?</span>
          <span className="mt-1 text-sm opacity-80">Get it out. Get a reframe. Get moving.</span>
        </a>

        <a href="/reset-60" className="mt-3 flex min-h-16 items-center justify-between rounded-3xl border border-brand px-6 active:bg-card">
          <span className="font-serif text-xl text-brand">60-second reset</span>
          <span className="text-sm text-muted">Works offline</span>
        </a>

        {open.length > 0 && (
          <section className="mt-12" aria-label="Open commitments">
            <h2 className="text-xs uppercase tracking-[0.2em] text-muted">Promises to yourself</h2>
            <ul className="mt-4 space-y-4">
              {open.map((c) => (
                <CommitmentCard key={c.id} c={c} onKept={setKept} />
              ))}
            </ul>
          </section>
        )}

        <div className="mt-14">
          <EvidenceStrip />
        </div>
      </main>

      {kept && (
        <div role="status" className="fixed inset-x-6 bottom-24 z-30 mx-auto max-w-md rounded-2xl bg-marigold px-5 py-4 text-center font-serif text-xl text-on-marigold">
          {kept}
        </div>
      )}
      <TabBar />
    </>
  );
}
