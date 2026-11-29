import "server-only";
import { anthropicProvider } from "@/lib/ai/anthropic";
import { fallbackFor } from "@/lib/ai/fallback";
import { openaiProvider } from "@/lib/ai/openai";
import { strictCoach, type CoachResult } from "@/lib/ai/schema";
import type { CoachProvider, CoachRequest } from "@/lib/ai/types";
import { looksUnsafe } from "@/lib/safety";

function provider(): CoachProvider {
  return process.env.AI_PROVIDER === "openai" ? openaiProvider : anthropicProvider;
}

/**
 * The whole coach contract: keyword safety pre-check → model → strict validation →
 * one retry → seeded fallback. Never throws.
 */
export async function coach(req: CoachRequest, opts: { forceBad?: boolean } = {}): Promise<CoachResult> {
  const text = [req.thought, req.answer].filter(Boolean).join("\n");
  if (looksUnsafe(text)) return { kind: "safety" };

  const schema = strictCoach(req.loops.map((l) => l.key));
  const p = provider();
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = opts.forceBad ? { nope: true } : await p.complete(req);
      const parsed = schema.safeParse(raw);
      if (parsed.success) {
        if (parsed.data.safety_flag) return { kind: "safety" };
        const out = parsed.data;
        // Once she's answered (or skipped), there is no second question.
        if (req.answer !== undefined) out.question = null;
        return { kind: "coach", output: out };
      }
      console.warn(`[coach] ${p.name} output failed validation (attempt ${attempt + 1})`, parsed.error.issues.slice(0, 3));
    } catch (e) {
      console.warn(`[coach] ${p.name} call failed (attempt ${attempt + 1})`, (e as Error).message);
    }
  }
  return { kind: "fallback", output: fallbackFor(req.thought, req.loops) };
}
