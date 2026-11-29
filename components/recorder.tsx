"use client";
import { useEffect, useRef, useState } from "react";
import { stopMic, type Mic } from "@/lib/mic";

const MAX_SECONDS = 180;

function pickMime(): string | undefined {
  const options = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];
  return options.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported?.(m));
}

const ext = (mime: string) => (mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm");

/**
 * Records from an already-open mic. Timer, simple waveform, Pause, Finish.
 * On Finish: uploads for transcription and hands back the text. Audio is never kept.
 */
export function Recorder({
  mic,
  onText,
  onFail,
  onCancel,
}: {
  mic: Mic;
  onText: (text: string) => void;
  onFail: (message: string) => void;
  onCancel: () => void;
}) {
  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(false);
  const cancelled = useRef(false);

  // Recorder + timer
  useEffect(() => {
    const mime = pickMime();
    const r = new MediaRecorder(mic.stream, mime ? { mimeType: mime } : undefined);
    rec.current = r;
    r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
    r.start(250);
    const t = setInterval(() => {
      if (!pausedRef.current) setSeconds((s) => s + 1);
    }, 1000);
    return () => {
      clearInterval(t);
      if (r.state !== "inactive") {
        cancelled.current = true;
        r.stop();
      }
      stopMic(mic);
    };
  }, [mic]);

  // Waveform: a scrolling row of bars from the mic level.
  useEffect(() => {
    if (!mic.ctx || !canvas.current) return;
    const analyser = mic.ctx.createAnalyser();
    analyser.fftSize = 512;
    mic.ctx.createMediaStreamSource(mic.stream).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    const levels: number[] = [];
    const c = canvas.current;
    const g = c.getContext("2d");
    const color = getComputedStyle(document.documentElement).getPropertyValue("--brand-text").trim() || "#741d38";
    let raf = 0;
    let frame = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!g) return;
      if (frame++ % 3 === 0) {
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (const v of data) peak = Math.max(peak, Math.abs(v - 128));
        levels.push(pausedRef.current ? 0 : Math.min(1, peak / 64));
        if (levels.length > 48) levels.shift();
      }
      const dpr = window.devicePixelRatio || 1;
      const w = c.clientWidth * dpr;
      const h = c.clientHeight * dpr;
      if (c.width !== w) c.width = w;
      if (c.height !== h) c.height = h;
      g.clearRect(0, 0, w, h);
      g.fillStyle = color;
      const bw = w / 48;
      levels.forEach((lv, i) => {
        const bh = Math.max(3 * dpr, lv * h);
        g.fillRect(i * bw + bw * 0.25, (h - bh) / 2, bw * 0.5, bh);
      });
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [mic]);

  useEffect(() => {
    if (seconds >= MAX_SECONDS && !busy) void finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  function togglePause() {
    const r = rec.current;
    if (!r) return;
    if (r.state === "recording") {
      r.pause();
      pausedRef.current = true;
      setPaused(true);
    } else if (r.state === "paused") {
      r.resume();
      pausedRef.current = false;
      setPaused(false);
    }
  }

  async function finish() {
    const r = rec.current;
    if (!r || busy) return;
    setBusy(true);
    const stopped = new Promise<void>((resolve) => (r.onstop = () => resolve()));
    if (r.state !== "inactive") r.stop();
    await stopped;
    stopMic(mic);
    const type = r.mimeType || "audio/mp4";
    const blob = new Blob(chunks.current, { type });
    chunks.current = [];
    if (blob.size < 1000) {
      onFail("Didn't catch anything. Try again, or type it.");
      return;
    }
    if (!navigator.onLine) {
      onFail("No signal to transcribe. Type it instead, or do the 60-second reset.");
      return;
    }
    try {
      const fd = new FormData();
      fd.append("audio", blob, `thought.${ext(type)}`);
      const res = await fetch("/api/transcribe", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
      if (!res.ok || !data.text) {
        onFail(
          data.error === "not_configured"
            ? "Voice isn't set up yet (missing OpenAI key). Type it for now."
            : "Couldn't transcribe that one. Type it, or try again.",
        );
        return;
      }
      onText(data.text);
    } catch {
      onFail("Couldn't transcribe that one. Type it, or try again.");
    }
  }

  const mm = String(Math.floor(seconds / 60));
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <section className="mt-10 flex flex-1 flex-col" aria-label="Recording">
      <p className="font-serif text-4xl leading-tight">{busy ? "Got it. Writing it down…" : paused ? "Paused." : "I'm listening."}</p>
      <p className="mt-2 text-muted">Say it messy. No one&apos;s grading this.</p>

      <div className="mt-10 flex items-center gap-4">
        <span className={`h-3 w-3 rounded-full ${paused || busy ? "bg-line" : "animate-pulse bg-brand-bg"}`} aria-hidden />
        <span className="font-serif text-5xl tabular-nums" aria-label={`${seconds} seconds recorded`}>
          {mm}:{ss}
        </span>
      </div>
      <canvas ref={canvas} className="mt-6 h-20 w-full" aria-hidden />

      <div className="mt-auto flex flex-col gap-3 pt-10">
        <button className="btn-primary" onClick={() => void finish()} disabled={busy}>
          {busy ? "Transcribing…" : "Finish"}
        </button>
        <div className="flex justify-between">
          <button className="btn-quiet" onClick={togglePause} disabled={busy}>
            {paused ? "Resume" : "Pause"}
          </button>
          <button className="btn-quiet" onClick={onCancel} disabled={busy}>
            Type instead
          </button>
        </div>
      </div>
    </section>
  );
}
