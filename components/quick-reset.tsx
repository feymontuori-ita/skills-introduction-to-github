"use client";
import { useEffect, useRef, useState } from "react";
import { minutesFromNow } from "@/lib/day";
import { addCommitment } from "@/lib/store";

// Screen C: 60-second reset. Offline, no AI. 10 + 10 + 20 + 20 seconds.
const STEPS = [
  { title: "Catch it", line: "I'm in the loop again.", seconds: 10 },
  { title: "Separate", line: "This is a thought, not a fact or an emergency.", seconds: 10 },
  { title: "Body", line: "Stand up. Unclench your jaw. Drop your shoulders. Breathe out slowly.", seconds: 20 },
  { title: "Redirect", line: "What's the next useful physical thing?", seconds: 20 },
];

const PICKS = [
  { label: "Eat something", action: "Eat something.", minimum: "Eat anything in the next 10 minutes.", due: 10 },
  { label: "Get dressed", action: "Get dressed.", minimum: "Put on one real piece of clothing.", due: 10 },
  { label: "Do 5 minutes of the task", action: "Do 5 minutes of the task.", minimum: "Open it. That's it.", due: 5 },
];

function buzz(ms = 30) {
  try {
    navigator.vibrate?.(ms);
  } catch {}
}

export function QuickReset() {
  const [step, setStep] = useState(0);
  const [left, setLeft] = useState(STEPS[0].seconds);
  const [closing, setClosing] = useState<string | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    buzz(40);
    setLeft(STEPS[step].seconds);
    tick.current = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => {
      if (tick.current) clearInterval(tick.current);
    };
  }, [step]);

  useEffect(() => {
    if (left > 0) return;
    if (step < STEPS.length - 1) setStep((s) => s + 1);
  }, [left, step]);

  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(() => (window.location.href = "/"), 3200);
    return () => clearTimeout(t);
  }, [closing]);

  function pick(p: (typeof PICKS)[number]) {
    addCommitment({ action: p.action, minimum_version: p.minimum, due_at: minutesFromNow(p.due), source: "quick_reset" });
    buzz(60);
    setClosing(p.action);
  }

  if (closing) {
    return (
      <button
        className="flex min-h-dvh w-full flex-col items-start justify-center bg-brand-bg px-8 text-left text-brand-ink"
        onClick={() => (window.location.href = "/")}
      >
        <span className="font-serif text-5xl leading-tight">Go. Your life is out there.</span>
        <span className="mt-6 text-lg opacity-80">{closing} It&apos;s on Today.</span>
      </button>
    );
  }

  const s = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <main className="screen">
      <div className="flex items-center justify-between">
        <ol className="flex gap-2" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((_, i) => (
            <li key={i} className={`h-1.5 w-8 rounded-full ${i <= step ? "bg-brand-bg" : "bg-line"}`} />
          ))}
        </ol>
        <a href="/" className="btn-quiet -mr-2 flex items-center">Exit</a>
      </div>

      <div className="flex flex-1 flex-col justify-center">
        <p className="text-sm uppercase tracking-[0.2em] text-muted">{s.title}</p>
        <p className="mt-4 font-serif text-4xl leading-tight" aria-live="polite">{s.line}</p>
        <p className="mt-10 font-serif text-8xl tabular-nums text-brand" aria-label={`${left} seconds`}>{left}</p>
      </div>

      {isLast ? (
        <div className="flex flex-col gap-3">
          {PICKS.map((p) => (
            <button key={p.label} className="btn-primary" onClick={() => pick(p)}>
              {p.label}
            </button>
          ))}
        </div>
      ) : (
        <button className="btn-quiet self-center" onClick={() => setStep((x) => x + 1)}>
          Next
        </button>
      )}
    </main>
  );
}
