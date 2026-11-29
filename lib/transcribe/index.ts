import "server-only";

// Swappable transcription. Default: OpenAI's transcription API. Audio stays in memory, never stored.
export async function transcribe(file: File): Promise<string> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("no_key");
  const form = new FormData();
  form.append("file", file, file.name || "thought.m4a");
  form.append("model", process.env.TRANSCRIBE_MODEL || "gpt-4o-mini-transcribe");
  form.append("response_format", "json");
  const res = await fetch(`${process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"}/audio/transcriptions`, {
    method: "POST",
    headers: { authorization: `Bearer ${key}` },
    body: form,
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new Error(`transcribe_${res.status}`);
  const data = (await res.json()) as { text?: string };
  return (data.text ?? "").trim();
}
