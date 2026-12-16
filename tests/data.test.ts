import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { embedded } from "../src/db/connection";
import { seedDemo } from "../src/db/demo";
import { migrate } from "../src/db/schema";
import {
  ConflictError, dedupeSameDayAttempts, exportData, markKnown, readDashboard, readDetail, save,
} from "../src/db/tracker";
import { catalog, DAILY_NEW, dailyPlan, exploreQueue } from "../src/lib/catalog";
import { dayKey, MAX_INTERVAL_DAYS, rebuildCard, schedule } from "../src/lib/scheduler";

test("FSRS uses New York calendar days across DST and clamps fractional intervals", async () => {
  for (const [lastSecond, today, tomorrow] of [
    ["2026-03-08T04:59:59Z", "2026-03-07", "2026-03-08"],
    ["2026-03-09T03:59:59Z", "2026-03-08", "2026-03-09"],
    ["2026-11-01T03:59:59Z", "2026-10-31", "2026-11-01"],
    ["2026-11-02T04:59:59Z", "2026-11-01", "2026-11-02"],
    ["2027-01-01T04:59:59Z", "2026-12-31", "2027-01-01"],
  ]) {
    assert.equal(dayKey(new Date(lastSecond)), today);
    assert.equal(dayKey(new Date(Date.parse(lastSecond) + 1000)), tomorrow);
    const review = await schedule(null, today);
    const previews = review.previews();
    assert.equal(previews[1], tomorrow);
    assert.ok(previews[2] > previews[1]);
    assert.ok(previews[4] > previews[3] && previews[3] > previews[2]);
    for (const grade of [1, 2, 3, 4] as const) {
      const result = review.rate(grade);
      assert.equal(result.due, previews[grade]);
      assert.equal(dayKey(new Date(result.card.dueAt)), result.due);
      assert.equal(result.revlog.rating, grade);
    }
  }
});

test("after Again, Hard Good and Easy no longer collapse to the same day", async () => {
  const today = "2026-11-01";
  const nextDay = "2026-11-02";
  const again = (await schedule(null, today)).rate(1);
  assert.equal(again.due, nextDay);
  const previews = (await schedule(again.card, nextDay)).previews();
  assert.equal(previews[1], "2026-11-03");
  assert.ok(previews[1] < previews[2] && previews[2] < previews[3] && previews[3] < previews[4]);
  for (const grade of [1, 2, 3, 4] as const) {
    const result = (await schedule(again.card, nextDay)).rate(grade);
    assert.equal(result.due, previews[grade]);
  }
});

test("FSRS intervals never exceed the interview-prep maximum", async () => {
  let day = "2026-01-01";
  let card = (await schedule(null, day)).rate(4).card;
  for (let i = 0; i < 24; i++) {
    day = dayKey(new Date(card.dueAt));
    card = (await schedule(card, day)).rate(4).card;
    assert.ok(card.scheduledDays <= MAX_INTERVAL_DAYS, `interval ${card.scheduledDays} on pass ${i}`);
  }
  assert.equal(card.scheduledDays, MAX_INTERVAL_DAYS);
});

test("explore queue stays in the active topic and caps at the daily new limit", () => {
  const firstTopic = catalog[0].topic;
  const secondTopic = catalog.find(p => p.topic !== firstTopic)!.topic;
  const inFirst = catalog.filter(p => p.topic === firstTopic);
  const inSecond = catalog.filter(p => p.topic === secondTopic);
  const problems = [
    ...inFirst.slice(0, 2).map((p, i) => ({
      ...p,
      solved: true,
      due: null,
      lastAttempt: `2026-11-0${1 + i}T12:00:00.000Z`,
      firstSavedAt: `2026-11-0${1 + i}T12:00:00.000Z`,
      bestId: null,
      versions: 1,
      attempts: 1,
    })),
    ...inSecond.slice(0, 2).map((p, i) => ({
      ...p,
      solved: true,
      due: null,
      lastAttempt: `2026-10-0${1 + i}T12:00:00.000Z`,
      firstSavedAt: `2026-10-0${1 + i}T12:00:00.000Z`,
      bestId: null,
      versions: 1,
      attempts: 1,
    })),
  ];
  const picks = exploreQueue({ problems });
  assert.ok(picks.length && picks.length <= DAILY_NEW);
  assert.ok(picks.every(p => p.topic === firstTopic));
  assert.ok(picks.every(p => !problems.some(row => row.slug === p.slug)));
});

test("daily plan asks for two new problems and every due review", () => {
  const due = {
    ...catalog[0],
    solved: true,
    due: "2026-11-04",
    lastAttempt: "2026-11-01T12:00:00.000Z",
    firstSavedAt: "2026-11-01T12:00:00.000Z",
    bestId: null,
    versions: 1,
    attempts: 2,
  };
  const fresh = {
    ...catalog[1],
    solved: true,
    due: "2026-11-10",
    lastAttempt: "2026-11-04T15:00:00.000Z",
    firstSavedAt: null,
    bestId: null,
    versions: 0,
    attempts: 1,
  };
  const plan = dailyPlan({
    today: "2026-11-04",
    activity: { "2026-11-04": 2 },
    problems: [due, fresh],
  });
  assert.equal(plan.newTarget, 2);
  assert.equal(plan.newDone, 1);
  assert.equal(plan.newRemaining, 1);
  assert.equal(plan.reviewsDue, 1);
  assert.equal(plan.reviewsDone, 0);
  assert.equal(plan.reviewTarget, 1);
  assert.equal(plan.explore.length, 1);
  assert.deepEqual(plan.newCompleted.map(p => p.slug), [fresh.slug]);
  assert.deepEqual(plan.reviewsPending.map(p => p.slug), [due.slug]);
  assert.equal(plan.complete, false);
});

test("first solution today counts as a new problem before a rating", () => {
  const saved = {
    ...catalog[2],
    solved: true,
    due: null,
    lastAttempt: null,
    firstSavedAt: "2026-11-04T16:00:00.000Z",
    bestId: null,
    versions: 1,
    attempts: 0,
  };
  const plan = dailyPlan({
    today: "2026-11-04",
    activity: {},
    problems: [saved],
  });
  assert.equal(plan.newDone, 1);
  assert.equal(plan.newRemaining, 1);
  assert.deepEqual(plan.newCompleted.map(p => p.slug), [saved.slug]);
  assert.equal(plan.explore.length, 1);
  assert.ok(!plan.explore.some(p => p.slug === saved.slug));
  assert.ok(plan.explore.every(p => p.topic === saved.topic));
});

test("a later save on an old problem does not count as a new problem", () => {
  const reviewed = {
    ...catalog[3],
    solved: true,
    due: "2026-11-20",
    lastAttempt: "2026-11-04T16:00:00.000Z",
    firstSavedAt: "2026-10-01T12:00:00.000Z",
    bestId: null,
    versions: 2,
    attempts: 3,
  };
  const plan = dailyPlan({
    today: "2026-11-04",
    activity: { "2026-11-04": 1 },
    problems: [reviewed],
  });
  assert.equal(plan.newDone, 0);
  assert.equal(plan.reviewsDone, 1);
  assert.deepEqual(plan.reviewsCompleted.map(p => p.slug), [reviewed.slug]);
  assert.equal(plan.reviewsDue, 0);
});

test("day is complete only after two new problems and no pending reviews", () => {
  const first = {
    ...catalog[4],
    solved: true,
    due: "2026-11-12",
    lastAttempt: "2026-11-04T14:00:00.000Z",
    firstSavedAt: "2026-11-04T13:00:00.000Z",
    bestId: null,
    versions: 1,
    attempts: 1,
  };
  const second = {
    ...catalog[5],
    solved: false,
    due: null,
    lastAttempt: null,
    firstSavedAt: "2026-11-04T15:00:00.000Z",
    bestId: null,
    versions: 1,
    attempts: 0,
  };
  const pending = dailyPlan({
    today: "2026-11-04",
    activity: {},
    problems: [first, { ...catalog[6], solved: true, due: "2026-11-04", lastAttempt: "2026-11-01T12:00:00.000Z", firstSavedAt: "2026-11-01T12:00:00.000Z", bestId: null, versions: 1, attempts: 2 }],
  });
  assert.equal(pending.complete, false);
  const done = dailyPlan({
    today: "2026-11-04",
    activity: { "2026-11-04": 1 },
    problems: [first, second],
  });
  assert.equal(done.newDone, 2);
  assert.equal(done.newRemaining, 0);
  assert.equal(done.explore.length, 0);
  assert.equal(done.complete, true);
});

const problem = catalog[0];
const solution = { code: `return "'); -- <script>"`, notes: "O(n)", language: "Python" };
const now = new Date("2026-11-02T04:59:59Z");

test("first and later duplicate ratings conflict; invalid pin rolls the entire review back", async (t) => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const read = () => db.transaction((tx) => readDetail(tx, problem, now));
  assert.equal((await read()).revision, 0);
  assert.deepEqual((await db.transaction(readDashboard)).problems, []);

  for (const revision of [0, 1]) {
    const attempt = () => db.transaction((tx) =>
      save(tx, problem, { revision, grade: revision === 0 ? 1 : 3, solution }, now));
    const results = await Promise.allSettled([attempt(), attempt()]);
    assert.equal(results.filter((item) => item.status === "fulfilled").length, 1);
    const rejected = results.find((item) => item.status === "rejected");
    assert.ok(rejected?.reason instanceof ConflictError);
    const detail = await read();
    assert.equal(detail.solved, true);
    // Same NY day re-rates update the one attempt; each save still adds a version.
    assert.equal(detail.attempts, 1);
    assert.equal(detail.versions, revision + 1);
    assert.equal(detail.history[0].grade, revision === 0 ? 1 : 3);
    assert.equal(detail.history[0].solutionId, detail.solutions[0].id);
  }
  const before = await db.transaction(exportData);
  const bestId = (await read()).solutions[0].id;
  await assert.rejects(db.transaction((tx) =>
    save(tx, catalog[1], { revision: 0, grade: 2, solution, bestId }, now)), ConflictError);
  assert.deepEqual(await db.transaction(exportData), before);

  const later = new Date("2026-11-04T05:00:00Z");
  const preview = await db.transaction((tx) => readDetail(tx, problem, later));
  await db.transaction((tx) => save(tx, problem, { revision: 2, grade: 1 }, later));
  const lapsed = await db.transaction((tx) => readDetail(tx, problem, later));
  assert.equal(lapsed.due, preview.previews[1]);
  assert.equal(lapsed.solved, true);
  assert.equal(lapsed.attempts, 2);
  const dashboard = await db.transaction(readDashboard);
  assert.deepEqual(dashboard.activity, { "2026-11-01": 1, "2026-11-04": 1 });
  const backup = await db.transaction(exportData);
  assert.equal(backup.attempts.length, 2);
  assert.equal(backup.solutions.length, 2);
  assert.ok(backup.attempts[1].revlog);
  assert.ok(backup.problems[0].card);
});

test("dedupeSameDayAttempts removes legacy same-day duplicates and keeps latest grade", async (t) => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  await db.transaction((tx) => save(tx, problem, { revision: 0, grade: 2, solution }, now));
  // Simulate pre-fix duplicates: insert a second same-day attempt by hand.
  await db.transaction(async (tx) => {
    await tx.query("UPDATE tracker_problems SET revision = revision + 1 WHERE slug = $1", [problem.slug]);
    await tx.query(
      `INSERT INTO tracker_attempts (slug, revision, created_at, grade, solution_id, revlog)
       VALUES ($1, 2, $2, 4, NULL, '{}'::jsonb)`,
      [problem.slug, now],
    );
  });
  const before = await db.transaction((tx) => readDetail(tx, problem, now));
  assert.equal(before.attempts, 2);
  const cleaned = await db.transaction((tx) => dedupeSameDayAttempts(tx, problem.slug));
  assert.deepEqual(cleaned, [problem.slug]);
  const after = await db.transaction((tx) => readDetail(tx, problem, now));
  assert.equal(after.attempts, 1);
  assert.equal(after.history.length, 1);
  assert.equal(after.history[0].grade, 4);
});

test("same-day re-rate updates one attempt and rebuilds due from pre-today card", async (t) => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const read = (when = now) => db.transaction((tx) => readDetail(tx, problem, when));
  await db.transaction((tx) => save(tx, problem, { revision: 0, grade: 2, solution }, now));
  const first = await read();
  assert.equal(first.attempts, 1);
  assert.equal(first.history[0].grade, 2);
  assert.equal(first.due, first.previews[2]);

  const expectedEasy = first.previews[4];
  await db.transaction((tx) => save(tx, problem, { revision: 1, grade: 4 }, now));
  const edited = await read();
  assert.equal(edited.attempts, 1);
  assert.equal(edited.history.length, 1);
  assert.equal(edited.history[0].grade, 4);
  assert.equal(edited.due, expectedEasy);
  // Previews stay anchored to the pre-today card while today's attempt exists.
  assert.deepEqual(edited.previews, first.previews);

  const later = new Date("2026-11-04T05:00:00Z");
  const nextDay = await read(later);
  assert.notDeepEqual(nextDay.previews, edited.previews);
  await db.transaction((tx) => save(tx, problem, { revision: 2, grade: 3 }, later));
  const secondDay = await read(later);
  assert.equal(secondDay.attempts, 2);
  assert.equal(secondDay.history[0].grade, 3);
});

test("deleting an attempt rebuilds FSRS from remaining history", async (t) => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const day1 = now;
  const day2 = new Date("2026-11-04T05:00:00Z");
  const day3 = new Date("2026-11-06T05:00:00Z");
  const read = (when = day3) => db.transaction((tx) => readDetail(tx, problem, when));

  await db.transaction((tx) => save(tx, problem, { revision: 0, grade: 2, solution }, day1));
  await db.transaction((tx) => save(tx, problem, { revision: 1, grade: 3 }, day2));
  await db.transaction((tx) => save(tx, problem, { revision: 2, grade: 4 }, day3));
  const full = await read();
  assert.equal(full.attempts, 3);
  assert.equal(full.history.length, 3);
  const [newest, middle, oldest] = full.history;
  assert.equal(newest.grade, 4);
  assert.equal(middle.grade, 3);
  assert.equal(oldest.grade, 2);

  // Delete the middle attempt → due matches replaying oldest + newest only.
  await db.transaction((tx) => save(tx, problem, {
    revision: full.revision, deleteAttemptRevision: middle.revision,
  }, day3));
  const withoutMiddle = await read();
  assert.equal(withoutMiddle.attempts, 2);
  assert.deepEqual(withoutMiddle.history.map((item) => item.grade), [4, 2]);
  const expected = await rebuildCard([
    { grade: 2, day: dayKey(day1) },
    { grade: 4, day: dayKey(day3) },
  ]);
  assert.ok(expected);
  assert.equal(withoutMiddle.due, dayKey(new Date(expected.dueAt)));

  // Stale problem revision conflicts and leaves history untouched.
  const beforeConflict = await read();
  await assert.rejects(db.transaction((tx) => save(tx, problem, {
    revision: withoutMiddle.revision - 1, deleteAttemptRevision: newest.revision,
  }, day3)), ConflictError);
  assert.deepEqual(await read(), beforeConflict);

  // Missing attempt revision also conflicts.
  await assert.rejects(db.transaction((tx) => save(tx, problem, {
    revision: withoutMiddle.revision, deleteAttemptRevision: 999,
  }, day3)), ConflictError);

  // Delete today's attempt → schedule falls back to the prior day only.
  const afterToday = await read();
  const todayAttempt = afterToday.history[0];
  assert.equal(dayKey(new Date(todayAttempt.createdAt)), dayKey(day3));
  await db.transaction((tx) => save(tx, problem, {
    revision: afterToday.revision, deleteAttemptRevision: todayAttempt.revision,
  }, day3));
  const priorOnly = await read();
  assert.equal(priorOnly.attempts, 1);
  assert.equal(priorOnly.history[0].grade, 2);
  const priorCard = await rebuildCard([{ grade: 2, day: dayKey(day1) }]);
  assert.ok(priorCard);
  assert.equal(priorOnly.due, dayKey(new Date(priorCard.dueAt)));
  // Previews match a fresh schedule from the remaining card (no same-day attempt).
  assert.deepEqual(priorOnly.previews, (await schedule(priorCard, dayKey(day3))).previews());

  // Delete the last attempt → clear card/due. A saved version still counts as complete.
  await db.transaction((tx) => save(tx, problem, {
    revision: priorOnly.revision, deleteAttemptRevision: priorOnly.history[0].revision,
  }, day3));
  const empty = await read();
  assert.equal(empty.attempts, 0);
  assert.deepEqual(empty.history, []);
  assert.equal(empty.due, null);
  assert.equal(empty.solved, true);
  assert.ok(empty.versions >= 1); // linked solution remains as a saved version
  const backup = await db.transaction(exportData);
  assert.equal(backup.attempts.length, 0);
  assert.equal(backup.problems[0].card, null);
  assert.equal(backup.problems[0].due, null);
});

test("ratings can reference a prior version only on the same problem", async (t) => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const other = catalog[1];
  for (const target of [problem, other]) {
    await db.transaction((tx) => save(tx, target, { revision: 0, solution }, now));
  }
  const read = () => db.transaction((tx) => readDetail(tx, problem, now));
  const original = (await read()).solutions[0].id;
  const foreign = (await db.transaction((tx) => readDetail(tx, other, now))).solutions[0].id;
  await db.transaction((tx) => save(tx, problem, {
    revision: 1, solution: { ...solution, code: "return 42" },
  }, now));

  const rate = (solutionId: string) => db.transaction((tx) =>
    save(tx, problem, { revision: 2, grade: 3, solutionId }, now));
  const before = await read();
  await assert.rejects(rate(foreign), ConflictError);
  await assert.rejects(rate("not-a-version"), ConflictError);
  assert.deepEqual(await read(), before);

  await rate(original);
  const rated = await read();
  assert.deepEqual(rated.solutions, before.solutions);
  assert.equal(rated.attempts, 1);
  assert.equal(rated.history[0].solutionId, original);
  assert.equal(rated.due, before.previews[3]);
});

test("migration and disk reopen preserve immutable solutions, pins and FSRS state", async (t) => {
  const path = await mkdtemp(join(tmpdir(), "recall-test-"));
  let db = await embedded(path);
  t.after(async () => {
    await db.close();
    await rm(path, { recursive: true, force: true });
  });
  await migrate(db);
  const read = () => db.transaction((tx) => readDetail(tx, problem, now));
  await db.transaction((tx) => save(tx, problem, { revision: 0, solution }, now));
  const first = await read();
  assert.equal(first.due, null);
  assert.equal(first.attempts, 0);
  assert.equal(first.solved, true);
  const bestId = first.solutions[0].id;
  await db.transaction((tx) => save(tx, problem, { revision: 1, grade: 2 }, now));
  const rated = await read();
  assert.equal(rated.solved, true);
  assert.equal(rated.due, first.previews[2]);
  await db.transaction((tx) => save(tx, problem, {
    revision: 2, solution: { ...solution, code: "return 42" },
  }, now));
  await db.transaction((tx) => save(tx, problem, { revision: 3, bestId }, now));
  await db.close();
  db = await embedded(path);
  await migrate(db);
  const reopened = await read();
  assert.equal(reopened.bestId, bestId);
  assert.deepEqual(reopened.solutions.map(({ code }) => code), ["return 42", solution.code]);
  assert.equal(reopened.due, rated.due);
  assert.deepEqual(reopened.history, rated.history);
  assert.deepEqual(reopened.previews, rated.previews);
  await db.transaction((tx) => save(tx, problem, { revision: 4, bestId: null }, now));
  assert.equal((await read()).bestId, null);
});

test("demo seeds only once with six due reviews and a four-day streak", async (t) => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  await db.transaction((tx) => seedDemo(tx, "2026-11-04"));
  await db.transaction((tx) => seedDemo(tx, "2026-11-05"));
  const data = await db.transaction((tx) => readDashboard(tx, new Date("2026-11-04T12:00Z")));
  assert.equal(data.problems.filter((p) => p.solved).length, 42);
  const due = data.problems.filter((p) => p.due && p.due <= data.today);
  assert.deepEqual(due.map((p) => [p.slug, p.due]), [
    ["two-sum", "2026-11-01"],
    ["valid-parentheses", "2026-11-02"],
    ["longest-substring-without-repeating-characters", "2026-11-03"],
    ["binary-tree-level-order-traversal", "2026-11-04"],
    ["merge-intervals", "2026-11-04"],
    ["product-of-array-except-self", "2026-11-04"],
  ]);
  assert.ok(due.every((p) => p.versions > 0));
  for (const day of ["2026-10-31", "2026-11-01", "2026-11-02", "2026-11-03"]) {
    assert.ok(data.activity[day] > 0);
  }
  assert.equal(data.activity["2026-10-30"], undefined);
});

test("a saved solution or a recorded rating completes the problem", async (t) => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const saved = catalog.find(p => p.slug === "longest-substring-without-repeating-characters")!;
  const again = catalog.find(p => p.slug === "longest-repeating-character-replacement")!;
  await db.transaction((tx) => save(tx, saved, { revision: 0, solution }, now));
  await db.transaction((tx) => save(tx, again, { revision: 0, grade: 1 }, now));
  const dashboard = await db.transaction((tx) => readDashboard(tx, now));
  const savedRow = dashboard.problems.find(p => p.slug === saved.slug);
  const againRow = dashboard.problems.find(p => p.slug === again.slug);
  assert.equal(savedRow?.solved, true);
  assert.equal(savedRow?.due, null);
  assert.equal(againRow?.solved, true);
  assert.equal(againRow?.attempts, 1);
  const plan = dailyPlan({ ...dashboard, today: dayKey(now) });
  assert.deepEqual(plan.newCompleted.map(p => p.slug).sort(), [again.slug, saved.slug].sort());
  assert.equal(dashboard.problems.filter(p => p.solved).length, 2);
  const known = await db.transaction((tx) => markKnown(tx, [saved, again], now));
  assert.deepEqual(known.skipped, [saved.slug, again.slug]);
  assert.deepEqual(known.marked, []);
});

test("markKnown rates unsolved problems Easy and skips already solved", async (t) => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const fresh = catalog[1];
  const known = catalog[2];
  await db.transaction((tx) => save(tx, known, { revision: 0, grade: 3 }, now));
  const result = await db.transaction((tx) => markKnown(tx, [fresh, known], now));
  assert.deepEqual(result.marked, [fresh.slug]);
  assert.deepEqual(result.skipped, [known.slug]);
  const detail = await db.transaction((tx) => readDetail(tx, fresh, now));
  assert.equal(detail.solved, true);
  assert.equal(detail.history[0].grade, 4);
  assert.ok(detail.due && detail.due > dayKey(now));
});

test("markKnown staggers Easy dues across multiple calendar days", async (t) => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const batch = catalog.slice(10, 24);
  const result = await db.transaction((tx) => markKnown(tx, batch, now));
  assert.equal(result.marked.length, batch.length);
  const dues = new Set<string>();
  for (const problem of batch) {
    const detail = await db.transaction((tx) => readDetail(tx, problem, now));
    assert.ok(detail.due);
    dues.add(detail.due!);
  }
  assert.ok(dues.size > 1, `expected staggered dues, got ${[...dues].join(",")}`);
});
