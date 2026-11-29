"use client";
import { useEffect, useState } from "react";
import { dayKey } from "@/lib/day";
import { DEFAULT_MANIFESTO } from "@/lib/manifesto";
import { markMorningPageSeen, useStore } from "@/lib/store";

// First open of each day: the manifesto, full screen. One tap to dismiss.
export function MorningPage() {
  const ready = useStore((s) => s.ready);
  const seenLocal = useStore((s) => s.morningSeenOn);
  const seenServer = useStore((s) => s.profile?.last_morning_page_on ?? null);
  const manifesto = useStore((s) => s.profile?.manifesto) || DEFAULT_MANIFESTO;
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(dayKey(new Date())), []);

  if (!ready || !today || seenLocal === today || seenServer === today) return null;

  const [first, ...lines] = manifesto.split("\n").filter((l) => l.trim());
  const isWordmark = /^T\s*O\s*D\s*A\s*Y\.?$/i.test(first ?? "");

  return (
    <button
      type="button"
      onClick={() => markMorningPageSeen(today)}
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ivory px-6 text-left"
      style={{ paddingTop: "max(env(safe-area-inset-top), 3rem)", paddingBottom: "max(env(safe-area-inset-bottom), 2rem)" }}
      aria-label="Morning page. Tap to begin your day."
    >
      <span className="mx-auto w-full max-w-md">
        <span className="block font-serif text-4xl tracking-[0.18em]">
          {isWordmark ? (
            <>
              T O D A Y<span className="text-brand">.</span>
            </>
          ) : (
            first
          )}
        </span>
        <span className="mt-8 block space-y-3">
          {(isWordmark ? lines : [first, ...lines]).map((l, i) => (
            <span key={i} className="block font-serif text-[1.35rem] leading-snug">
              {l}
            </span>
          ))}
        </span>
        <span className="mt-10 block text-sm uppercase tracking-[0.2em] text-muted">Tap to begin</span>
      </span>
    </button>
  );
}
