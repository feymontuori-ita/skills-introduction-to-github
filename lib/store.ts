"use client";
// Offline-first store. Everything reads from a local copy (localStorage),
// writes go to the local copy + an outbox, and the outbox syncs to Supabase
// whenever we're online. Works with zero signal after the first load.
import { useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import { SEED } from "@/lib/seed";

export type Loop = {
  id: string;
  key: string;
  label: string;
  trigger: string | null;
  thought: string | null;
  reframe: string | null;
  editable: boolean;
  created_at: string;
};

export type Reframe = {
  id: string;
  session_id?: string | null;
  loop_key: string | null;
  trigger_thought: string | null;
  text: string;
  principle: string | null;
  next_move: string | null;
  next_move_minutes: number | null;
  source: "seed" | "session";
  favorite: boolean;
  created_at: string;
};

export type CommitmentStatus = "open" | "started" | "done" | "missed" | "dropped";

export type Commitment = {
  id: string;
  session_id?: string | null;
  source: "reset" | "quick_reset" | "manual";
  action: string;
  minimum_version: string | null;
  due_at: string;
  status: CommitmentStatus;
  completed_at: string | null;
  miss_reason: string | null;
  parent_id: string | null;
  created_at: string;
};

export type SessionLite = { id: string; created_at: string; safety_flag: boolean; loop_key: string | null };

export type Profile = {
  user_id: string;
  manifesto: string | null;
  trusted_contact_name?: string | null;
  trusted_contact_phone?: string | null;
  timezone: string;
  last_morning_page_on: string | null;
};

type RowTable = "loops" | "reframes" | "commitments";
type Op =
  | { table: RowTable; kind: "upsert"; row: Record<string, unknown> }
  | { table: RowTable; kind: "delete"; id: string }
  | { table: "profile"; kind: "patch"; patch: Partial<Profile> };

export type State = {
  ready: boolean;
  syncing: boolean;
  userId: string | null;
  loops: Loop[];
  reframes: Reframe[];
  commitments: Commitment[];
  sessions: SessionLite[];
  profile: Profile | null;
  outbox: Op[];
  lastSync: string | null;
  morningSeenOn: string | null;
};

const KEY = "today.store.v1";
const EMPTY: State = {
  ready: false,
  syncing: false,
  userId: null,
  loops: [],
  reframes: [],
  commitments: [],
  sessions: [],
  profile: null,
  outbox: [],
  lastSync: null,
  morningSeenOn: null,
};

let state: State = EMPTY;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function persist() {
  try {
    const { ready: _r, syncing: _s, ...rest } = state;
    localStorage.setItem(KEY, JSON.stringify(rest));
  } catch {
    // Storage full or blocked: the app keeps working in memory.
  }
}

function set(patch: Partial<State>, save = true) {
  state = { ...state, ...patch };
  if (save) persist();
  emit();
}

// ── Hook ────────────────────────────────────────────────────────
export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      init();
      return () => listeners.delete(cb);
    },
    () => select(state),
    () => select(EMPTY),
  );
}

export function getState() {
  return state;
}

// ── Boot ────────────────────────────────────────────────────────
let booted = false;
function init() {
  if (booted || typeof window === "undefined") return;
  booted = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...EMPTY, ...JSON.parse(raw) };
  } catch {
    /* corrupt cache: start fresh, server will refill it */
  }
  state = { ...state, ready: true };
  queueMicrotask(emit);
  window.addEventListener("online", () => void sync());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void sync();
  });
  void sync();
}

// ── Sync ────────────────────────────────────────────────────────
let syncTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSync() {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => void sync(), 300);
}

let inflight: Promise<void> | null = null;
export function sync(): Promise<void> {
  if (inflight) return inflight;
  if (typeof navigator !== "undefined" && !navigator.onLine) return Promise.resolve();
  inflight = doSync().finally(() => {
    inflight = null;
  });
  return inflight;
}

function isNetworkError(e: unknown) {
  return e instanceof TypeError || (e as { message?: string })?.message?.includes("fetch");
}

async function flushOutbox(supabase: ReturnType<typeof createClient>, userId: string): Promise<boolean> {
  while (state.outbox.length) {
    const op = state.outbox[0];
    try {
      let error: { code?: string; message: string } | null = null;
      if (op.kind === "upsert") {
        ({ error } = await supabase.from(op.table).upsert(op.row, { onConflict: "id" }));
      } else if (op.kind === "delete") {
        ({ error } = await supabase.from(op.table).delete().eq("id", op.id));
      } else {
        ({ error } = await supabase.from("profile").update(op.patch).eq("user_id", userId));
      }
      if (error) {
        // A rejected row (e.g. duplicate) would block everything behind it forever. Drop it.
        if (isNetworkError(error)) return false;
        console.warn("[today] dropped sync op", op.table, error.message);
      }
    } catch (e) {
      if (isNetworkError(e)) return false;
      console.warn("[today] dropped sync op", op.table, e);
    }
    set({ outbox: state.outbox.slice(1) });
  }
  return true;
}

function applyOps<T extends { id: string }>(rows: T[], table: RowTable, ops: Op[]): T[] {
  let out = rows;
  for (const op of ops) {
    if (op.table !== table) continue;
    if (op.kind === "upsert") {
      const row = op.row as unknown as T;
      const i = out.findIndex((r) => r.id === row.id);
      out = i >= 0 ? out.map((r) => (r.id === row.id ? { ...r, ...row } : r)) : [...out, row];
    } else if (op.kind === "delete") {
      out = out.filter((r) => r.id !== op.id);
    }
  }
  return out;
}

async function doSync() {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return;
  if (userId !== state.userId) {
    // Different account on this device: never mix data.
    if (state.userId) set({ ...EMPTY, ready: true });
    set({ userId });
  }
  set({ syncing: true }, false);
  try {
    if (!(await flushOutbox(supabase, userId))) return;

    const [loops, reframes, commitments, sessions, profile] = await Promise.all([
      supabase.from("loops").select("*").order("created_at"),
      supabase.from("reframes").select("*").order("created_at", { ascending: false }),
      supabase.from("commitments").select("*").order("due_at"),
      supabase.from("sessions").select("id, created_at, safety_flag, loop_key").order("created_at"),
      supabase.from("profile").select("user_id, manifesto, timezone, last_morning_page_on, trusted_contact_name, trusted_contact_phone").maybeSingle(),
    ]);
    if (loops.error || reframes.error || commitments.error || sessions.error) return;

    const pending = state.outbox;
    set({
      loops: applyOps((loops.data ?? []) as Loop[], "loops", pending),
      reframes: applyOps((reframes.data ?? []) as Reframe[], "reframes", pending),
      commitments: applyOps((commitments.data ?? []) as Commitment[], "commitments", pending),
      sessions: (sessions.data ?? []) as SessionLite[],
      profile: (profile.data as Profile | null) ?? state.profile,
      lastSync: new Date().toISOString(),
    });

    if (state.loops.length === 0) {
      seed();
      await flushOutbox(supabase, userId);
    }
  } catch {
    /* offline mid-sync: try again later */
  } finally {
    set({ syncing: false }, false);
  }
}

// ── Seed (first run only) ───────────────────────────────────────
function seed() {
  const now = Date.now();
  const loops: Loop[] = [];
  const reframes: Reframe[] = [];
  const ops: Op[] = [];
  SEED.forEach((s, i) => {
    const created_at = new Date(now + i).toISOString();
    const loop: Loop = {
      id: crypto.randomUUID(),
      key: s.key,
      label: s.label,
      trigger: s.trigger,
      thought: s.thought,
      reframe: s.reframe,
      editable: true,
      created_at,
    };
    const reframe: Reframe = {
      id: crypto.randomUUID(),
      loop_key: s.key,
      trigger_thought: s.thought,
      text: s.reframe,
      principle: s.principle,
      next_move: s.next_move,
      next_move_minutes: s.minutes,
      source: "seed",
      favorite: false,
      created_at,
    };
    loops.push(loop);
    reframes.push(reframe);
    ops.push({ table: "loops", kind: "upsert", row: loop }, { table: "reframes", kind: "upsert", row: reframe });
  });
  set({ loops, reframes: [...reframes].reverse(), outbox: [...state.outbox, ...ops] });
}

// ── Mutations ───────────────────────────────────────────────────
function enqueue(op: Op) {
  init();
  set({ outbox: [...state.outbox, op] });
  scheduleSync();
}

export function addCommitment(input: {
  action: string;
  minimum_version?: string | null;
  due_at: string;
  source: Commitment["source"];
  session_id?: string | null;
}): Commitment {
  init(); // a screen may write before anything has read: load the saved copy first
  const c: Commitment = {
    id: crypto.randomUUID(),
    session_id: input.session_id ?? null,
    source: input.source,
    action: input.action,
    minimum_version: input.minimum_version ?? null,
    due_at: input.due_at,
    status: "open",
    completed_at: null,
    miss_reason: null,
    parent_id: null,
    created_at: new Date().toISOString(),
  };
  set({ commitments: [...state.commitments, c] });
  enqueue({ table: "commitments", kind: "upsert", row: c });
  return c;
}

export function updateCommitment(id: string, patch: Partial<Commitment>) {
  init();
  const current = state.commitments.find((c) => c.id === id);
  if (!current) return;
  const next = { ...current, ...patch };
  set({ commitments: state.commitments.map((c) => (c.id === id ? next : c)) });
  enqueue({ table: "commitments", kind: "upsert", row: next });
}

export function toggleFavorite(id: string) {
  init();
  const r = state.reframes.find((x) => x.id === id);
  if (!r) return;
  const next = { ...r, favorite: !r.favorite };
  set({ reframes: state.reframes.map((x) => (x.id === id ? next : x)) });
  enqueue({ table: "reframes", kind: "upsert", row: next });
}

export function deleteReframe(id: string) {
  init();
  set({ reframes: state.reframes.filter((x) => x.id !== id) });
  enqueue({ table: "reframes", kind: "delete", id });
}

export function setManifesto(text: string) {
  init();
  const manifesto = text.trim() || null;
  set({ profile: state.profile ? { ...state.profile, manifesto } : state.profile });
  enqueue({ table: "profile", kind: "patch", patch: { manifesto } });
}

export function markMorningPageSeen(day: string) {
  init();
  set({
    morningSeenOn: day,
    profile: state.profile ? { ...state.profile, last_morning_page_on: day } : state.profile,
  });
  enqueue({ table: "profile", kind: "patch", patch: { last_morning_page_on: day } });
}

/** A finished coach session, recorded server-side; mirror it locally so evidence updates at once. */
export function recordSession(s: SessionLite) {
  init();
  if (state.sessions.some((x) => x.id === s.id)) return;
  set({ sessions: [...state.sessions, s] });
}

export function addReframe(input: Omit<Reframe, "id" | "created_at" | "favorite" | "source">): Reframe {
  init();
  const r: Reframe = { ...input, id: crypto.randomUUID(), created_at: new Date().toISOString(), favorite: false, source: "session" };
  set({ reframes: [r, ...state.reframes] });
  enqueue({ table: "reframes", kind: "upsert", row: r });
  return r;
}

export function clearLocal() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  state = { ...EMPTY, ready: true };
  emit();
}
