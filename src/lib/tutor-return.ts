import { z } from "zod";

const key = "recall.tutor.return.v1";
const lifetime = 10 * 60_000;
const outcomes = z.enum(["approved", "cancelled", "limited", "expired"]);
export type Simulation = z.infer<typeof outcomes>;

// Only a development fixture. The hosted provider must verify consent and
// included-only usage on the server before accepting a review.
export function tutorSimulation(env: Record<string, string | undefined>) {
  if (env.NODE_ENV !== "development" || env.VERCEL || env.VERCEL_ENV || env.DATABASE_URL) return;
  return outcomes.safeParse(env.RECALL_TUTOR_SIMULATION).data;
}

const snapshot = z.object({
  path: z.string(),
  revision: z.int().nonnegative(),
  selected: z.string().nullable(),
  historyKey: z.string().optional(),
  draft: z.object({ code: z.string(), language: z.string(), notes: z.string() }).nullable(),
  editing: z.boolean(),
  elapsedMs: z.number().nonnegative().nullable(),
  finished: z.string().nullable(),
  unseen: z.boolean(),
  optimal: z.boolean(),
  editingRating: z.boolean(),
  scrollY: z.number(),
});
export type TutorSnapshot = z.infer<typeof snapshot>;
const saved = z.object({ id: z.uuid(), at: z.number(), snapshot });
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function rememberTutor(store: Store, state: TutorSnapshot, now = Date.now()) {
  const id = crypto.randomUUID();
  store.setItem(key, JSON.stringify({ id, at: now, snapshot: snapshot.parse(state) }));
  return id;
}

// This ID correlates UI state only. It never grants access to a plan.
export function resumeTutor(store: Store, id: string, path: string, revision: number,
  outcome: Simulation, now = Date.now()) {
  const raw = store.getItem(key);
  if (!raw) return;
  let value: unknown;
  try { value = JSON.parse(raw); } catch { store.removeItem(key); return; }
  const result = saved.safeParse(value);
  if (!result.success) {
    store.removeItem(key);
    return;
  }
  const { id: expected, at, snapshot: state } = result.data;
  if (id !== expected || state.path !== path) return;
  store.removeItem(key);
  const stale = state.revision !== revision;
  const expired = now < at || now - at >= lifetime || outcome === "expired";
  return {
    state,
    stale,
    start: state.elapsedMs === null ? null : now - state.elapsedMs,
    outcome: stale ? "changed" as const : expired ? "expired" as const : outcome,
  };
}
