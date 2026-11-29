// The three evidence numbers. Computed from the data, never stored, never reset.
import { dayKey } from "@/lib/day";
import type { Commitment, SessionLite } from "@/lib/store";

export type Evidence = { promisesKept: number; loopsInterrupted: number; daysShowedUp: number };

export function computeEvidence(commitments: Commitment[], sessions: SessionLite[]): Evidence {
  // Actions, not feelings logged: a coach session counts once it ended in a commitment.
  const committed = new Set(commitments.map((c) => c.session_id).filter(Boolean));
  const real = sessions.filter((s) => !s.safety_flag && committed.has(s.id));
  const kept = commitments.filter((c) => c.status === "done");
  const quick = commitments.filter((c) => c.source === "quick_reset");

  const days = new Set<string>();
  kept.forEach((c) => days.add(dayKey(c.completed_at ?? c.created_at)));
  quick.forEach((c) => days.add(dayKey(c.created_at)));
  real.forEach((s) => days.add(dayKey(s.created_at)));

  return {
    promisesKept: kept.length,
    loopsInterrupted: real.length + quick.length,
    daysShowedUp: days.size,
  };
}
