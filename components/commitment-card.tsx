"use client";
import { useState } from "react";
import { formatDue, minutesFromNow, tomorrowMorning, tonight } from "@/lib/day";
import { type Commitment, updateCommitment } from "@/lib/store";

const KEPT = ["Another promise kept.", "You chose action over rumination.", "Evidence added."];

type Mode = "idle" | "reschedule" | "smaller";

export function CommitmentCard({ c, onKept }: { c: Commitment; onKept: (line: string) => void }) {
  const [mode, setMode] = useState<Mode>("idle");
  const [smaller, setSmaller] = useState("");
  const due = formatDue(c.due_at);

  function done() {
    updateCommitment(c.id, { status: "done", completed_at: new Date().toISOString() });
    if ("vibrate" in navigator) navigator.vibrate?.(20);
    onKept(KEPT[Math.floor(Math.random() * KEPT.length)]);
  }

  function makeSmaller() {
    if (c.minimum_version && c.minimum_version !== c.action) {
      updateCommitment(c.id, { action: c.minimum_version, minimum_version: null });
      return;
    }
    setMode("smaller");
  }

  function saveSmaller() {
    const text = smaller.trim();
    if (!text) return;
    updateCommitment(c.id, { action: text, minimum_version: null });
    setSmaller("");
    setMode("idle");
  }

  function reschedule(due_at: string) {
    updateCommitment(c.id, { due_at });
    setMode("idle");
  }

  return (
    <li className="card">
      <p className={`text-xs uppercase tracking-[0.2em] ${due.overdue ? "text-brand" : "text-muted"}`}>{due.label}</p>
      <p className="mt-2 font-serif text-2xl leading-snug">{c.action}</p>
      {c.minimum_version && <p className="mt-1 text-sm text-muted">Minimum: {c.minimum_version}</p>}

      {mode === "idle" && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button className="btn-primary flex-1" onClick={done}>
            Done
          </button>
          <button className="btn-quiet" onClick={makeSmaller}>
            Make it smaller
          </button>
          <button className="btn-quiet" onClick={() => setMode("reschedule")}>
            Reschedule
          </button>
        </div>
      )}

      {mode === "reschedule" && (
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button className="chip" onClick={() => reschedule(minutesFromNow(15))}>In 15 min</button>
          <button className="chip" onClick={() => reschedule(minutesFromNow(60))}>In 1 hour</button>
          <button className="chip" onClick={() => reschedule(tonight())}>Tonight</button>
          <button className="chip" onClick={() => reschedule(tomorrowMorning())}>Tomorrow 9am</button>
          <button className="btn-quiet col-span-2" onClick={() => setMode("idle")}>Never mind</button>
        </div>
      )}

      {mode === "smaller" && (
        <form
          className="mt-5 flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            saveSmaller();
          }}
        >
          <label htmlFor={`smaller-${c.id}`} className="text-sm text-muted">
            What&apos;s the 2-minute version?
          </label>
          <input id={`smaller-${c.id}`} className="field" value={smaller} onChange={(e) => setSmaller(e.target.value)} autoFocus />
          <div className="flex gap-2">
            <button className="btn-primary flex-1" disabled={!smaller.trim()}>Make it this</button>
            <button type="button" className="btn-quiet" onClick={() => setMode("idle")}>Cancel</button>
          </div>
        </form>
      )}
    </li>
  );
}
