export type LoopContext = { key: string; label: string; trigger: string | null; thought: string | null; reframe: string | null };

export type CoachRequest = {
  thought: string;
  question?: string | null;
  answer?: string | null;
  localTime?: string;
  loops: LoopContext[];
};

/** A provider returns the raw parsed JSON (unknown) or throws. Validation happens in lib/ai/index.ts. */
export interface CoachProvider {
  name: string;
  complete(req: CoachRequest): Promise<unknown>;
}
