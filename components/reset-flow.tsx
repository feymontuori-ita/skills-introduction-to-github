"use client";
import { useEffect, useRef, useState } from "react";
import { Recorder } from "@/components/recorder";
import { SafetyScreen } from "@/components/safety-screen";
import { TabBar } from "@/components/tab-bar";
import { TodayLetters } from "@/components/today-letters";
import { minutesFromNow, tonight } from "@/lib/day";
import type { CoachOutput } from "@/lib/ai/schema";
import { MIC_DENIED, startMic, takePendingMic, type Mic } from "@/lib/mic";
import { looksUnsafe } from "@/lib/safety";
import { addCommitment, addReframe, recordSession, useStore } from "@/lib/store";

// Screen B: THE RESET. Capture → read-back (+ one optional question) → reframe → commit → close.
type Stage = "capture" | "thinking" | "question" | "reframe" | "commit" | "close" | "safety";
type Coach = { kind: "coach" | "fallback"; output: CoachOutput };
type ApiResult =
  | { kind: "safety"; session: { id: string; created_at: string } | null }
  | { kind: "coach" | "fallback"; output: CoachOutput; session: { id: string; created_at: string } | null };

const LETTER: Record<Stage, number> = { capture: 0, thinking: 0, question: 1, reframe: 2, commit: 3, close: 4, safety: 0 };

const WHEN = [
  { key: "15", label: "In 15 min", at: () => minutesFromNow(15) },
  { key: "60", label: "In 1 hour", at: () => minutesFromNow(60) },
  { key: "tonight", label: "Tonight", at: () => tonight() },
  { key: "custom", label: "Custom", at: () => "" },
] as const;

function localInputValue(d: Date) {
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60_000).toISOString().slice(0, 16);
}

export function ResetFlow() {
  const loops = useStore((s) => s.loops);
  const [stage, setStage] = useState<Stage>("capture");
  const [thought, setThought] = useState("");
  const [answer, setAnswer] = useState("");
  const [coach, setCoach] = useState<Coach | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [when, setWhen] = useState<(typeof WHEN)[number]["key"]>("15");
  const [custom, setCustom] = useState(() => localInputValue(new Date(Date.now() + 30 * 60_000)));
  const [minimum, setMinimum] = useState("");
  const started = useRef(Date.now());
  const [mic, setMic] = useState<Mic | null>(null);
  const [inputMode, setInputMode] = useState<"text" | "voice">("text");
  const [heard, setHeard] = useState(false);

  // Arrived from Today's button with the mic already open? Start recording right away.
  useEffect(() => {
    const m = takePendingMic();
    if (m) setMic(m);
    const p = new URLSearchParams(window.location.search).get("mic");
    if (p === "denied") setError(MIC_DENIED);
    else if (p === "unsupported" || p === "error") setError("Voice isn't available here. Typing works.");
  }, []);

  async function talk() {
    setError(null);
    const r = await startMic();
    if (r.ok) setMic(r.mic);
    else setError(r.reason === "denied" ? MIC_DENIED : "Voice isn't available here. Typing works.");
  }

  useEffect(() => {
    if (stage !== "close") return;
    const t = setTimeout(() => (window.location.href = "/"), 3500);
    return () => clearTimeout(t);
  }, [stage]);

  async function ask(extra: { question?: string | null; answer?: string | null } = {}) {
    const text = [thought, extra.answer].filter(Boolean).join("\n");
    if (looksUnsafe(text)) {
      setStage("safety");
      // Still record it server-side as a safety session (never counted, never gamified).
      void call(extra).catch(() => {});
      return;
    }
    if (!navigator.onLine) {
      setError("The coach needs signal. The 60-second reset works offline.");
      return;
    }
    setError(null);
    setStage("thinking");
    try {
      const res = await call(extra);
      if (res.kind === "safety") {
        setStage("safety");
        return;
      }
      setCoach({ kind: res.kind, output: res.output });
      setMinimum(res.output.minimum_version);
      if (res.session) {
        setSessionId(res.session.id);
        recordSession({ id: res.session.id, created_at: res.session.created_at, safety_flag: false, loop_key: res.output.loop_id });
      }
      setStage(res.kind === "coach" && res.output.question ? "question" : "reframe");
    } catch {
      setError("Couldn't reach the coach. Try again, or do the 60-second reset.");
      setStage(coach ? "question" : "capture");
    }
  }

  async function call(extra: { question?: string | null; answer?: string | null }): Promise<ApiResult> {
    const forceBad = new URLSearchParams(window.location.search).get("forceBad") === "1";
    const res = await fetch("/api/coach", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        thought,
        ...extra,
        localTime: new Date().toLocaleString(undefined, { weekday: "long", hour: "numeric", minute: "2-digit" }),
        inputMode,
        forceBad,
      }),
    });
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  }

  function commit() {
    if (!coach) return;
    const o = coach.output;
    const due = when === "custom" ? new Date(custom).toISOString() : WHEN.find((w) => w.key === when)!.at();
    addCommitment({ action: o.next_move.action, minimum_version: minimum.trim() || null, due_at: due, source: "reset", session_id: sessionId });
    addReframe({
      session_id: sessionId,
      loop_key: o.loop_id,
      trigger_thought: thought.length > 160 ? `${thought.slice(0, 157)}…` : thought,
      text: o.reframe,
      principle: o.principle,
      next_move: o.next_move.action,
      next_move_minutes: o.next_move.minutes,
    });
    try {
      navigator.vibrate?.(40);
    } catch {}
    console.info(`[today] capture → commitment in ${Math.round((Date.now() - started.current) / 1000)}s`);
    setStage("close");
  }

  if (stage === "safety") return <SafetyScreen />;

  if (stage === "close") {
    return (
      <button
        className="flex min-h-dvh w-full flex-col items-start justify-center bg-brand-bg px-8 text-left text-brand-ink"
        onClick={() => (window.location.href = "/")}
      >
        <span className="font-serif text-5xl leading-tight">Go. Your life is out there.</span>
        <span className="mt-6 text-lg opacity-80">Saved to your Library. Your promise is on Today.</span>
      </button>
    );
  }

  const o = coach?.output;
  const loopLabel = o?.loop_id ? loops.find((l) => l.key === o.loop_id)?.label : null;

  return (
    <>
      <main className="screen pb-28">
        <TodayLetters at={LETTER[stage]} />

        {stage === "capture" && mic && (
          <Recorder
            mic={mic}
            onText={(text) => {
              setMic(null);
              setThought(text);
              setInputMode("voice");
              setHeard(true);
            }}
            onFail={(msg) => {
              setMic(null);
              setError(msg);
            }}
            onCancel={() => setMic(null)}
          />
        )}

        {(stage === "capture" || stage === "thinking") && !mic && (
          <form
            className="mt-10 flex flex-1 flex-col"
            onSubmit={(e) => {
              e.preventDefault();
              if (thought.trim()) void ask();
            }}
          >
            <label htmlFor="thought" className="font-serif text-4xl leading-tight">
              {heard ? "Here's what I heard." : "What's on your mind?"}
            </label>
            <p className="mt-2 text-muted">{heard ? "Fix anything that's off, then go." : "Say it messy. No one's grading this."}</p>
            {!thought && !heard && (
              <button type="button" onClick={() => void talk()} className="mt-6 flex min-h-24 items-center justify-center rounded-[2rem] bg-brand-bg font-serif text-3xl text-brand-ink active:bg-brand-pressed">
                Tap to talk
              </button>
            )}
            <textarea
              id="thought"
              value={thought}
              onChange={(e) => setThought(e.target.value)}
              placeholder={heard ? "" : "Or type it here…"}
              rows={6}
              disabled={stage === "thinking"}
              className="field mt-4 min-h-40 py-3 text-lg leading-relaxed"
            />
            {error && <p className="mt-3 text-sm" role="status">{error} {error.includes("60-second") && <a className="text-brand underline" href="/reset-60">Open it</a>}</p>}
            <button className="btn-primary mt-6" disabled={!thought.trim() || stage === "thinking"}>
              {stage === "thinking" ? "Reading it back…" : "Read it back to me"}
            </button>
            {heard && stage === "capture" && (
              <button type="button" className="btn-quiet mt-2 self-center" onClick={() => { setThought(""); setHeard(false); void talk(); }}>
                Record again
              </button>
            )}
          </form>
        )}

        {o && (stage === "question" || stage === "reframe" || stage === "commit") && (
          <section className="card mt-8 space-y-4" aria-label="Read-back">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted">What you&apos;re feeling</p>
              <p className="mt-1 font-serif text-2xl">{o.emotions.join(" · ")}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted">The loop</p>
              <p className="mt-1">
                {loopLabel ?? (o.possible_pattern ? `Possibly ${o.possible_pattern}` : "A new one. Noted.")}
                {loopLabel && o.possible_pattern ? <span className="text-muted"> · possibly {o.possible_pattern}</span> : null}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3">
              <p><span className="text-xs uppercase tracking-[0.2em] text-muted">Facts · </span>{o.facts}</p>
              <p><span className="text-xs uppercase tracking-[0.2em] text-muted">Story · </span>{o.story}</p>
            </div>
          </section>
        )}

        {o && stage === "question" && (
          <form
            className="mt-6 flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (answer.trim()) void ask({ question: o.question, answer: answer.trim() });
            }}
          >
            <label htmlFor="answer" className="font-serif text-2xl leading-snug">{o.question}</label>
            <input id="answer" className="field" value={answer} onChange={(e) => setAnswer(e.target.value)} autoFocus />
            {error && <p className="text-sm" role="status">{error}</p>}
            <button className="btn-primary" disabled={!answer.trim()}>Answer</button>
            <button type="button" className="btn-quiet" onClick={() => void ask({ question: null, answer: null })}>
              Skip, just reframe it.
            </button>
          </form>
        )}

        {o && (stage === "reframe" || stage === "commit") && (
          <section className="mt-4 rounded-3xl bg-brand-bg p-6 text-brand-ink" aria-label="Reframe">
            {coach?.kind === "fallback" && (
              <p className="mb-4 text-sm opacity-80">The coach is quiet right now. Here&apos;s one that&apos;s worked before.</p>
            )}
            <p className="font-serif text-3xl leading-tight">{o.reframe}</p>
            <p className="mt-4 opacity-90">{o.principle}</p>
            <div className="mt-6 border-t border-white/20 pt-4">
              <p className="text-xs uppercase tracking-[0.2em] opacity-70">Next move · {o.next_move.minutes} min</p>
              <p className="mt-1 text-lg">{o.next_move.action}</p>
            </div>
          </section>
        )}

        {o && stage === "reframe" && (
          <div className="mt-6 flex flex-col gap-2">
            <button className="btn-primary" onClick={() => setStage("commit")}>I&apos;ll do it</button>
            {coach?.kind === "fallback" && <a href="/reset-60" className="btn-quiet self-center">Do the 60-second reset instead</a>}
          </div>
        )}

        {o && stage === "commit" && (
          <section className="mt-6" aria-label="Commit">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">When?</p>
            <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup">
              {WHEN.map((w) => (
                <button
                  key={w.key}
                  role="radio"
                  aria-checked={when === w.key}
                  className={`chip ${when === w.key ? "border-brand text-brand" : ""}`}
                  onClick={() => setWhen(w.key)}
                >
                  {w.label}
                </button>
              ))}
            </div>
            {when === "custom" && (
              <input type="datetime-local" className="field mt-3" value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="Custom time" />
            )}
            <label htmlFor="minimum" className="mt-6 block text-xs uppercase tracking-[0.2em] text-muted">
              Minimum version
            </label>
            <input id="minimum" className="field mt-2" value={minimum} onChange={(e) => setMinimum(e.target.value)} />
            <button className="btn-primary mt-6 w-full" onClick={commit}>Commit</button>
          </section>
        )}
      </main>
      <TabBar />
    </>
  );
}
