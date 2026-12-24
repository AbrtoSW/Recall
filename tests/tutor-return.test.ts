import { test } from "node:test";
import assert from "node:assert/strict";
import { rememberTutor, resumeTutor, tutorSimulation, type TutorSnapshot } from "../src/lib/tutor-return";

const state: TutorSnapshot = {
  path: "/problems/two-sum?review=1", revision: 14, selected: "old", historyKey: "attempt-3",
  draft: { code: "return [0,1]", notes: "unsaved", language: "Python" },
  elapsedMs: 45_300, finished: null, editing: true, editingRating: false,
  scrollY: 412, unseen: false, optimal: false,
};

function tab() {
  const data = new Map<string, string>();
  return {
    setItem: (k: string, v: string) => data.set(k, v),
    getItem: (k: string) => data.get(k) ?? null,
    removeItem: (k: string) => data.delete(k),
  };
}

test("return restores the selected attempt and edit once, excluding consent time", () => {
  const store = tab();
  const id = rememberTutor(store, state, 100_000);
  assert.equal(resumeTutor(tab(), id, state.path, 14, "approved"), undefined);
  assert.equal(resumeTutor(store, "wrong", state.path, 14, "approved"), undefined);
  assert.equal(resumeTutor(store, id, "/problems/two-sum", 14, "approved"), undefined);
  const restored = resumeTutor(store, id, state.path, 14, "approved", 160_000);
  assert.deepEqual(restored, { state, stale: false, start: 114_700, outcome: "approved" });
  assert.equal(resumeTutor(store, id, state.path, 14, "approved"), undefined);
});

test("limits, cancellation and timeout preserve finished time and historical solution", () => {
  const history = { ...state, draft: null, editing: false, finished: "12:13", elapsedMs: null };
  for (const outcome of ["limited", "cancelled", "expired"] as const) {
    const store = tab();
    const id = rememberTutor(store, history, 0);
    const result = outcome === "expired"
      ? resumeTutor(store, id, state.path, 14, "approved", 600_000)
      : resumeTutor(store, id, state.path, 14, outcome, 1);
    assert.deepEqual(result, { state: history, stale: false, start: null, outcome });
  }
});

test("revision change blocks review while retaining unsaved work", () => {
  const store = tab();
  const id = rememberTutor(store, state);
  const result = resumeTutor(store, id, state.path, 15, "approved");
  assert.equal(result?.outcome, "changed");
  assert.deepEqual(result?.state.draft, state.draft);
});

test("malformed storage cannot trigger restoration", () => {
  for (const raw of ["{", "{}"]) {
    assert.equal(resumeTutor({ ...tab(), getItem: () => raw }, "", state.path, 14, "approved"), undefined);
  }
});

test("approval simulation is opt-in and disabled on hosted deployments", () => {
  const env = { NODE_ENV: "development", RECALL_TUTOR_SIMULATION: "approved" };
  assert.equal(tutorSimulation(env), "approved");
  for (const patch of [{ NODE_ENV: "production" }, { VERCEL: "1" }, { VERCEL_ENV: "preview" },
    { DATABASE_URL: "configured" }, { RECALL_TUTOR_SIMULATION: "" }]) {
    assert.equal(tutorSimulation({ ...env, ...patch }), undefined);
  }
});
