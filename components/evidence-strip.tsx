"use client";
import { computeEvidence } from "@/lib/evidence";
import { useStore } from "@/lib/store";

export function EvidenceStrip() {
  const commitments = useStore((s) => s.commitments);
  const sessions = useStore((s) => s.sessions);
  const ready = useStore((s) => s.ready);
  const e = computeEvidence(commitments, sessions);
  const items = [
    { n: e.promisesKept, label: "Promises kept" },
    { n: e.loopsInterrupted, label: "Loops interrupted" },
    { n: e.daysShowedUp, label: "Days I showed up" },
  ];
  return (
    <section aria-label="Your evidence" className="grid grid-cols-3 gap-3">
      {items.map((i) => (
        <div key={i.label}>
          <p className="font-serif text-5xl leading-none">
            <span className="border-b-4 border-marigold">{ready ? i.n : " "}</span>
          </p>
          <p className="mt-3 text-xs uppercase leading-snug tracking-[0.14em] text-muted">{i.label}</p>
        </div>
      ))}
    </section>
  );
}
