import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { coach } from "@/lib/ai";
import type { LoopContext } from "@/lib/ai/types";
import { isAllowedEmail } from "@/lib/env.server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({
  thought: z.string().trim().min(1).max(4000),
  question: z.string().max(500).nullable().optional(),
  answer: z.string().max(2000).nullable().optional(),
  localTime: z.string().max(80).optional(),
  inputMode: z.enum(["text", "voice"]).default("text"),
  forceBad: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user || !isAllowedEmail(auth.user.email)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const body = parsed.data;

  const { data: loopRows } = await supabase.from("loops").select("key, label, trigger, thought, reframe");
  const loops = (loopRows ?? []) as LoopContext[];

  const result = await coach(
    { thought: body.thought, question: body.question, answer: body.answer, localTime: body.localTime, loops },
    // Checkpoint test: force an invalid model response to prove the fallback. Off unless enabled.
    { forceBad: Boolean(body.forceBad) && process.env.ALLOW_FORCE_BAD === "1" },
  );

  // First pass that asks a question isn't a session yet; the final answer is.
  const final = result.kind !== "coach" || !result.output.question;
  let sessionId: string | null = null;
  if (final) {
    const transcript = [body.thought, body.answer ? `\n\n[Answer] ${body.answer}` : ""].join("");
    const { data: row } = await supabase
      .from("sessions")
      .insert({
        transcript,
        input_mode: body.inputMode,
        ai_output: result.kind === "safety" ? null : result.output,
        loop_key: result.kind === "safety" ? null : result.output.loop_id,
        safety_flag: result.kind === "safety",
        used_fallback: result.kind === "fallback",
      })
      .select("id, created_at")
      .single();
    sessionId = row?.id ?? null;
    return NextResponse.json({ ...result, session: row ?? null, sessionId });
  }
  return NextResponse.json({ ...result, session: null, sessionId });
}
