import { z } from "zod";

// What the model must return. Sent to the API as the structured-output format.
export const CoachOutput = z.object({
  emotions: z.array(z.string()),
  loop_id: z.string().nullable(),
  possible_pattern: z.string().nullable(),
  facts: z.string(),
  story: z.string(),
  question: z.string().nullable(),
  reframe: z.string(),
  principle: z.string(),
  next_move: z.object({ action: z.string(), minutes: z.number() }),
  minimum_version: z.string(),
  safety_flag: z.boolean(),
});
export type CoachOutput = z.infer<typeof CoachOutput>;

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const short = (max = 25) => z.string().trim().min(1).refine((s) => words(s) <= max, `Max ${max} words`);

// The stricter rules we enforce after parsing (word limits, ranges, known loops).
export function strictCoach(loopKeys: string[]) {
  return z.object({
    emotions: z.array(z.string().trim().min(1)).min(1).max(2),
    loop_id: z
      .string()
      .nullable()
      .transform((k) => (k && loopKeys.includes(k) ? k : null)), // an unknown loop is just "no known loop"
    possible_pattern: short().nullable(),
    facts: short(),
    story: short(),
    question: short().nullable(),
    reframe: short(),
    principle: short(),
    next_move: z.object({ action: short(), minutes: z.number().int().min(1).max(120) }),
    minimum_version: short(),
    safety_flag: z.boolean(),
  });
}

export type CoachResult =
  | { kind: "coach"; output: CoachOutput }
  | { kind: "fallback"; output: CoachOutput }
  | { kind: "safety" };
