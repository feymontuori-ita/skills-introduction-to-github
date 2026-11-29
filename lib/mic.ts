"use client";
// Start the microphone from inside a tap (iOS needs the gesture for audio).
export type Mic = { stream: MediaStream; ctx: AudioContext | null };
export type MicResult = { ok: true; mic: Mic } | { ok: false; reason: "denied" | "unsupported" | "error" };

export async function startMic(): Promise<MicResult> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    return { ok: false, reason: "unsupported" };
  }
  // Create the AudioContext synchronously, before any await, so the tap still counts.
  let ctx: AudioContext | null = null;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    ctx = AC ? new AC() : null;
    void ctx?.resume();
  } catch {
    ctx = null; // waveform is a nicety; recording works without it
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    return { ok: true, mic: { stream, ctx } };
  } catch (e) {
    void ctx?.close();
    const name = (e as DOMException)?.name;
    return { ok: false, reason: name === "NotAllowedError" || name === "SecurityError" ? "denied" : "error" };
  }
}

export function stopMic(mic: Mic | null) {
  mic?.stream.getTracks().forEach((t) => t.stop());
  void mic?.ctx?.close().catch(() => {});
}

export const MIC_DENIED =
  "The mic is off for TODAY. Turn it on in iPhone Settings → Safari → Microphone (or tap aA → Website Settings). Typing works too.";

// Hand-off from Today's button to the Reset screen (client-side navigation keeps the stream alive).
let pending: Mic | null = null;
export function setPendingMic(mic: Mic) {
  pending = mic;
}
export function takePendingMic(): Mic | null {
  const m = pending;
  pending = null;
  return m;
}
