import "server-only";
import { COACH_RULES, loopsBlock, userTurn } from "@/lib/ai/prompt";
import type { CoachProvider, CoachRequest } from "@/lib/ai/types";

// Optional provider (AI_PROVIDER=openai). Asks for a JSON object; validation happens upstream.
export const openaiProvider: CoachProvider = {
  name: "openai",
  async complete(req: CoachRequest) {
    const res = await fetch(`${process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: `${COACH_RULES}\n\n${loopsBlock(req.loops)}\n\nReply with the JSON object only.` },
          { role: "user", content: userTurn(req) },
        ],
      }),
    });
    if (!res.ok) throw new Error(`openai ${res.status}`);
    const data = await res.json();
    return JSON.parse(data.choices?.[0]?.message?.content ?? "null");
  },
};
