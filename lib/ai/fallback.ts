import { SEED } from "@/lib/seed";
import type { CoachOutput } from "@/lib/ai/schema";
import type { LoopContext } from "@/lib/ai/types";

// When the coach is down or its answer won't validate: the closest seeded reframe.
// Matching is plain word overlap with each loop's trigger + thought. Boring on purpose.
const STOP = new Set("i me my the a an and to of is it in on that this be for with just so but at am im i'm".split(" "));
const tokens = (s: string) =>
  s.toLowerCase().replace(/[^a-z' ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

export function fallbackFor(thought: string, loops: LoopContext[]): CoachOutput {
  const want = new Set(tokens(thought));
  const source = loops.length ? loops : SEED;
  let best = source[0];
  let bestScore = -1;
  for (const l of source) {
    const score = tokens(`${l.label} ${l.trigger ?? ""} ${l.thought ?? ""}`).filter((w) => want.has(w)).length;
    if (score > bestScore) {
      best = l;
      bestScore = score;
    }
  }
  const seed = SEED.find((s) => s.key === best.key);
  const matched = bestScore > 0;
  return {
    emotions: ["overloaded"],
    loop_id: matched ? best.key : null,
    possible_pattern: null,
    facts: "You noticed the loop and opened the app. That's the hard part.",
    story: "Whatever your mind is predicting right now.",
    question: null,
    reframe: (matched ? best.reframe : null) ?? "I can change the direction of the next five minutes.",
    principle: (matched ? seed?.principle : null) ?? "One thought. One decision. One action.",
    next_move: { action: (matched ? seed?.next_move : null) ?? "Stand up, drink water, step outside for two minutes.", minutes: (matched ? seed?.minutes : null) ?? 5 },
    minimum_version: "Stand up. That counts.",
    safety_flag: false,
  };
}
