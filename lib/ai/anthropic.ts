import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { COACH_RULES, loopsBlock, userTurn } from "@/lib/ai/prompt";
import { CoachOutput } from "@/lib/ai/schema";
import type { CoachProvider, CoachRequest } from "@/lib/ai/types";

// Only the app's own key, never ambient credentials from the machine. Server-only.
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY ?? null, authToken: null });

export class RefusedError extends Error {}

export const anthropicProvider: CoachProvider = {
  name: "anthropic",
  async complete(req: CoachRequest) {
    const res = await client.beta.messages.parse(
      {
        model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
        max_tokens: 2000,
        // Low effort: this is a short, in-the-moment reply. Speed matters (90-second target).
        output_config: { effort: "low", format: betaZodOutputFormat(CoachOutput) },
        // If a safety classifier declines, retry on a fallback model inside the same call.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: [
          { type: "text", text: COACH_RULES, cache_control: { type: "ephemeral" } },
          { type: "text", text: loopsBlock(req.loops) },
        ],
        messages: [{ role: "user", content: userTurn(req) }],
      },
      { timeout: 30_000, maxRetries: 1 },
    );
    if (res.stop_reason === "refusal") throw new RefusedError("refused");
    return res.parsed_output;
  },
};
