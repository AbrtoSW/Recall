import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { embedded } from "../src/db/connection";
import { seedDemo } from "../src/db/demo";
import { migrate } from "../src/db/schema";
import {
  ConflictError, dedupeSameDayAttempts, exportData, markKnown, readDashboard, readDetail, save, saveSettings,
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

const dashboardDefaults = {
  settings: { desiredRetention: 0.82, curriculum: "sprint" as const, reviewOnlyThreshold: 5 },
  reviewOnly: false, coldMediums: { total: 0, passed: 0 },
};
const active = { imported: false, status: "active" as const, lapses: 0, lastMode: null };

test("sprint prioritizes core Mediums then classic Hards, standard follows the catalog", () => {
  const { settings } = dashboardDefaults;
  const problems = catalog.map(p => ({ ...active, ...p, solved: true, due: null,
    lastAttempt: null, firstSavedAt: null, bestId: null, versions: 1, attempts: 0 }));
  const picked: typeof problems = [];
  for (let i = 0; i < 150; i++) {
    const queue = exploreQueue({ settings, problems: picked });
    assert.equal(queue.length, DAILY_NEW);
    picked.push(problems.find(p => p.slug === queue[0].slug)!);
  }
  assert.equal(picked[0].slug, "group-anagrams");
  assert.ok(picked.slice(0, 59).every(p => p.difficulty === "Medium"));
  assert.equal(picked[59].slug, "trapping-rain-water");
  assert.equal(new Set(picked.map(p => p.slug)).size, 150);
  assert.deepEqual(exploreQueue({ settings: { ...settings, curriculum: "standard" }, problems: [] }), [catalog[0]]);
  assert.ok(dailyPlan({ ...dashboardDefaults, problems, today: "2026-11-04", activity: {} }).complete);
});

test("lapses lead the queue and completed full-code reviews never reduce the pending list", () => {
  const today = "2026-11-04";
  const problems = catalog.slice(0, 7).map((p, i) => ({
    ...active, ...p, solved: true, due: i === 0 ? "2026-11-02" : today,
    lastAttempt: "2026-10-01T12:00:00Z", firstSavedAt: null, bestId: null,
    attempts: 2, versions: 0, lapses: i === 4 ? 2 : 0,
  }));
  const completed = problems.slice(5).map(p => ({
    ...p, due: "2026-11-30", lastAttempt: "2026-11-04T12:00:00Z", lastMode: "full_code" as const,
  }));
  const plan = dailyPlan({ ...dashboardDefaults, today, activity: {}, problems: [...problems.slice(0, 5), ...completed] });
  assert.equal(plan.reviewsDue, 5);
  assert.equal(plan.suggestReviewOnly, true);
  assert.deepEqual(plan.reviewsPending.slice(0, 2), [problems[4], problems[0]]);
});

test("daily plan asks for one new problem and every due review", () => {
  const due = {
    ...active, ...catalog[0],
    solved: true,
    due: "2026-11-04",
    lastAttempt: "2026-11-01T12:00:00.000Z",
    firstSavedAt: "2026-11-01T12:00:00.000Z",
    bestId: null,
    versions: 1,
    attempts: 2,
  };
  const fresh = {
    ...active, ...catalog[1],
    solved: true,
    due: "2026-11-10",
    lastAttempt: "2026-11-04T15:00:00.000Z",
    firstSavedAt: null,
    bestId: null,
    versions: 0,
    attempts: 1,
  };
  const plan = dailyPlan({
    ...dashboardDefaults,
    today: "2026-11-04",
    activity: { "2026-11-04": 2 },
    problems: [due, fresh],
  });
  assert.equal(plan.newTarget, 1);
  assert.equal(plan.newDone, 1);
  assert.equal(plan.newRemaining, 0);
  assert.equal(plan.reviewsDue, 1);
  assert.equal(plan.reviewsDone, 0);
  assert.equal(plan.reviewTarget, 1);
  assert.equal(plan.explore.length, 0);
  assert.deepEqual(plan.newCompleted.map(p => p.slug), [fresh.slug]);
  assert.deepEqual(plan.reviewsPending.map(p => p.slug), [due.slug]);
  assert.equal(plan.complete, false);
});

test("first solution today counts as a new problem before a rating", () => {
  const saved = {
    ...active, ...catalog[2],
    solved: true,
    due: null,
    lastAttempt: null,
    firstSavedAt: "2026-11-04T16:00:00.000Z",
    bestId: null,
    versions: 1,
    attempts: 0,
  };
  const plan = dailyPlan({
    ...dashboardDefaults,
    today: "2026-11-04",
    activity: {},
    problems: [saved],
  });
  assert.equal(plan.newDone, 1);
  assert.equal(plan.newRemaining, 0);
  assert.deepEqual(plan.newCompleted.map(p => p.slug), [saved.slug]);
  assert.equal(plan.explore.length, 0);
  assert.equal(plan.complete, true);
});

test("a later save on an old problem does not count as a new problem", () => {
  const reviewed = {
    ...active, ...catalog[3],
    solved: true,
    due: "2026-11-20",
    lastAttempt: "2026-11-04T16:00:00.000Z",
    firstSavedAt: "2026-10-01T12:00:00.000Z",
    bestId: null,
    versions: 2,
    attempts: 3,
  };
  const plan = dailyPlan({
    ...dashboardDefaults,
    today: "2026-11-04",
    activity: { "2026-11-04": 1 },
    problems: [reviewed],
  });
  assert.equal(plan.newDone, 0);
  assert.equal(plan.reviewsDone, 1);
  assert.deepEqual(plan.reviewsCompleted.map(p => p.slug), [reviewed.slug]);
  assert.equal(plan.reviewsDue, 0);
});

test("day is complete after one new problem and no pending reviews", () => {
  const first = {
    ...active, ...catalog[4],
    solved: true,
    due: "2026-11-12",
    lastAttempt: "2026-11-04T14:00:00.000Z",
    firstSavedAt: "2026-11-04T13:00:00.000Z",
    bestId: null,
    versions: 1,
    attempts: 1,
  };
  const second = {
    ...active, ...catalog[5],
    solved: false,
    due: null,
    lastAttempt: null,
    firstSavedAt: "2026-11-04T15:00:00.000Z",
    bestId: null,
    versions: 1,
    attempts: 0,
  };
  const pending = dailyPlan({
    ...dashboardDefaults,
    today: "2026-11-04",
    activity: {},
    problems: [first, { ...active, ...catalog[6], solved: true, due: "2026-11-04", lastAttempt: "2026-11-01T12:00:00.000Z", firstSavedAt: "2026-11-01T12:00:00.000Z", bestId: null, versions: 1, attempts: 2 }],
  });
  assert.equal(pending.complete, false);
  const done = dailyPlan({
    ...dashboardDefaults,
    today: "2026-11-04",
    activity: { "2026-11-04": 1 },
    problems: [first, second],
  });
  assert.equal(done.newDone, 1);
  assert.equal(done.newRemaining, 0);
  assert.equal(done.explore.length, 0);
  assert.equal(done.complete, true);
});

const problem = catalog[0];
const solution = { code: `return "'); -- <script>"`, notes: "O(n)", language: "Python" };
const now = new Date("2026-11-02T04:59:59Z");

test("all due cards stay selectable on review-only days and a full-code review clears just its card", async t => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const yesterday = new Date("2026-10-31T15:00Z");
  const tomorrow = new Date("2026-11-02T05:00Z");
  const today = dayKey(now);
  const read = (when = now) => db.transaction(tx => readDashboard(tx, when));
  const queue = catalog.slice(0, 12);
  await db.transaction(async tx => {
    for (const p of queue) await save(tx, p, { revision: 0, grade: 1 }, yesterday);
  });
  const initial = await read();
  assert.deepEqual(initial.settings, dashboardDefaults.settings);
  assert.equal(dailyPlan(initial).suggestReviewOnly, true);
  assert.equal(dailyPlan(initial).explore.length, 1);
  await db.transaction(tx => saveSettings(tx, { reviewOnly: true, today }, now));
  const only = dailyPlan(await read());
  assert.equal(only.newTarget, 0);
  assert.equal(only.explore.length, 0);
  assert.equal(only.reviewsPending.length, queue.length);
  assert.equal(only.complete, false);
  assert.equal((await read(tomorrow)).reviewOnly, false);
  await assert.rejects(db.transaction(tx => saveSettings(tx, { reviewOnly: true, today }, tomorrow)), ConflictError);
  const p = queue[7];
  const detail = () => db.transaction(tx => readDetail(tx, p, now));
  const expected = (await detail()).previews[3];
  await db.transaction(tx => save(tx, p, { revision: 1, grade: 3, mode: "full_code", durationSeconds: 131 }, now));
  const after = dailyPlan(await read());
  assert.equal(after.reviewsPending.length, queue.length - 1);
  assert.ok(!after.reviewsPending.some(item => item.slug === p.slug));
  assert.equal(after.reviewsCompleted[0].lastMode, "full_code");
  assert.equal(after.reviewsCompleted[0].due, expected);
  assert.ok(expected > today);
  await db.transaction(tx => save(tx, p, { revision: 2, grade: 2 }, now));
  const edited = await detail();
  assert.equal(edited.attempts, 2);
  assert.equal(edited.history[0].durationSeconds, 131);
  assert.equal(edited.history[0].mode, "full_code");
  assert.equal(edited.history[0].solutionId, null);
  await db.transaction(tx => saveSettings(tx, { reviewOnly: false, today }, now));
  assert.equal(dailyPlan(await read()).newTarget, 1);
});

test("suspension and archiving exclude a due Easy until resumed without losing its schedule", async t => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const later = new Date("2027-11-02T15:00Z");
  const read = () => db.transaction(tx => readDashboard(tx, later));
  await db.transaction(tx => save(tx, problem, { revision: 0, grade: 3, solution, mode: "full_code", durationSeconds: 599 }, now));
  const before = dailyPlan(await read()).reviewsPending[0];
  assert.equal(before.difficulty, "Easy");
  await db.transaction(tx => save(tx, problem, { revision: 1, status: "suspended" }, later));
  assert.deepEqual(dailyPlan(await read()).reviewsPending, []);
  assert.equal((await db.transaction(exportData)).problems[0].status, "suspended");
  await db.transaction(tx => save(tx, problem, { revision: 2, status: "archived" }, later));
  assert.deepEqual(dailyPlan(await read()).reviewsPending, []);
  await db.transaction(tx => save(tx, problem, { revision: 3, status: "active" }, later));
  assert.deepEqual(dailyPlan(await read()).reviewsPending, [before]);
});

test("upgrade preserves old due dates and replay uses the retention in effect at each rating", async t => {
  const db = await embedded();
  t.after(() => db.close());
  const oldSql = await readFile("src/db/migrations/001_tracker.sql", "utf8");
  const old = (await schedule(null, dayKey(now), 0.9)).rate(3);
  await db.transaction(async tx => {
    await tx.exec(oldSql);
    await tx.query(`INSERT INTO tracker_problems (slug,title,topic,difficulty,revision,card,due)
      VALUES ($1,$2,$3,$4,1,$5,$6)`, [problem.slug, problem.title, problem.topic, problem.difficulty, JSON.stringify(old.card), old.due]);
    await tx.query("INSERT INTO tracker_attempts (slug,revision,created_at,grade,revlog) VALUES ($1,1,$2,3,$3)",
      [problem.slug, now, JSON.stringify(old.revlog)]);
  });
  await migrate(db);
  const later = new Date("2026-11-06T14:00Z");
  const read = () => db.transaction(tx => readDetail(tx, problem, later));
  const settings = { desiredRetention: 0.85, reviewOnlyThreshold: 1, curriculum: "standard" as const };
  await db.transaction(tx => saveSettings(tx, settings));
  await migrate(db);
  assert.deepEqual((await db.transaction(readDashboard)).settings, settings);
  const before = await read();
  assert.equal(before.due, old.due);
  assert.equal(before.lastMode, null);
  assert.deepEqual(before.previews, (await schedule(old.card, dayKey(later), 0.85)).previews());
  await db.transaction(tx => save(tx, problem, { revision: 1, grade: 2 }, later));
  assert.equal((await read()).due, before.previews[2]);
  await db.transaction(tx => saveSettings(tx, dashboardDefaults.settings));
  await db.transaction(tx => save(tx, problem, { revision: 2, grade: 3 }, new Date("2026-11-20T15:00Z")));
  await db.transaction(tx => save(tx, problem, { revision: 3, deleteAttemptRevision: 3 }));
  assert.equal((await read()).due, before.previews[2]);
  const backup = await db.transaction(exportData);
  assert.deepEqual(backup.attempts.map(a => a.retention), [0.9, 0.85]);
});

test("cold Mediums require an explicit unseen tag and an optimal solve under 30 minutes to pass", async t => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const mediums = catalog.filter(p => p.difficulty === "Medium");
  for (const [i, durationSeconds] of [1799, 1800, 900, 800, 600].entries()) {
    await db.transaction(tx => save(tx, mediums[i], {
      revision: 0, grade: i === 4 ? 1 : 3, mode: "full_code", durationSeconds,
      isUnseen: i !== 3, optimal: i !== 2 && i !== 3,
    }, now));
  }
  assert.deepEqual((await db.transaction(readDashboard)).coldMediums, { total: 4, passed: 1 });
  await assert.rejects(db.transaction(tx => save(tx, mediums[0], {
    revision: 1, grade: 3, mode: "full_code", durationSeconds: 1, isUnseen: true,
  }, new Date("2026-12-01T12:00Z"))), ConflictError);
});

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

  // Delete the last attempt → clear card/due and delete the last linked solution.
  await db.transaction((tx) => save(tx, problem, {
    revision: priorOnly.revision, deleteAttemptRevision: priorOnly.history[0].revision,
  }, day3));
  const empty = await read();
  assert.equal(empty.attempts, 0);
  assert.deepEqual(empty.history, []);
  assert.equal(empty.due, null);
  assert.equal(empty.solved, false);
  assert.equal(empty.versions, 0);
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

test("editing a timed version preserves its original date, links, pin, duration and schedule", async t => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const read = () => db.transaction(tx => readDetail(tx, problem, now));
  await db.transaction(tx => save(tx, problem, {
    revision: 0, solution, mode: "full_code", durationSeconds: 611,
  }, now));
  const saved = await read();
  const original = saved.solutions[0];
  assert.equal(original.durationSeconds, 611);
  assert.equal(saved.attempts, 0);
  await db.transaction(tx => save(tx, problem, { revision: 1, bestId: original.id }, now));
  const updated = { ...solution, code: "return 42;", language: "C++", notes: "Corrected" };
  await db.transaction(tx => save(tx, problem, {
    revision: 2, grade: 2, editSolutionId: original.id, solution: updated, mode: "full_code", durationSeconds: 611,
  }, now));
  const rated = await read();
  assert.equal(rated.versions, 1);
  assert.equal(rated.history[0].solutionId, original.id);
  assert.equal(rated.history[0].durationSeconds, 611);
  await db.transaction(tx => save(tx, problem, { revision: 3, solution, mode: "full_code", durationSeconds: 303 }, now));
  const before = await read();
  const edit = { revision: 4, solution: { ...updated, notes: "Final" }, editSolutionId: original.id };
  await assert.rejects(db.transaction(tx => save(tx, problem, { ...edit, revision: 3 }, now)), ConflictError);
  await assert.rejects(db.transaction(tx => save(tx, problem, { ...edit, editSolutionId: crypto.randomUUID() }, now)), ConflictError);
  await db.transaction(tx => save(tx, catalog[1], { revision: 0, solution }, now));
  await assert.rejects(db.transaction(tx => save(tx, catalog[1], { ...edit, revision: 1 }, now)), ConflictError);
  assert.deepEqual(await read(), before);
  await db.transaction(tx => save(tx, problem, edit, new Date("2026-11-05T12:00Z")));
  await migrate(db);
  const after = await read();
  assert.equal(after.versions, 2);
  assert.equal(after.bestId, original.id);
  assert.equal(after.due, before.due);
  assert.deepEqual(after.history, before.history);
  assert.deepEqual(after.solutions, [before.solutions[0], { ...original, ...edit.solution }]);
  assert.equal(after.solutions[0].durationSeconds, 303);
});

test("migration and disk reopen preserve solutions, pins and FSRS state", async (t) => {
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

test("an unrated save completes the problem and an Again rating alone does not", async (t) => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const saved = catalog.find(p => p.slug === "longest-substring-without-repeating-characters")!;
  const again = catalog.find(p => p.slug === "longest-repeating-character-replacement")!;
  await db.transaction((tx) => save(tx, saved, { revision: 0, solution }, now));
  await db.transaction((tx) => save(tx, again, { revision: 0, grade: 1 }, now));
  const dashboard = await db.transaction(readDashboard);
  const savedRow = dashboard.problems.find(p => p.slug === saved.slug);
  const againRow = dashboard.problems.find(p => p.slug === again.slug);
  assert.equal(savedRow?.solved, true);
  assert.equal(savedRow?.due, null);
  assert.equal(againRow?.solved, false);
  assert.equal(againRow?.attempts, 1);
  const known = await db.transaction((tx) => markKnown(tx, [saved, again], now));
  assert.deepEqual(known.skipped, [saved.slug]);
  assert.deepEqual(known.marked, [again.slug]);
});

test("markKnown skips solved cards and creates no artificial grade", async (t) => {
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
  assert.deepEqual(detail.history, []);
  assert.ok(detail.imported);
  assert.ok(detail.due && detail.due > dayKey(now));
});

test("a whole roadmap import reserves one date per problem in difficulty order, with no fake activity", async t => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const result = await db.transaction(tx => markKnown(tx, catalog, now));
  assert.equal(result.marked.length, 150);
  const data = await db.transaction(tx => readDashboard(tx, now));
  assert.deepEqual(data.activity, {});
  assert.equal(dailyPlan(data).newDone, 0);
  assert.equal(new Set(data.problems.map(p => p.due)).size, 150);
  assert.ok(data.problems.every(p => p.imported && p.solved && p.attempts === 0));
  assert.deepEqual([...new Set(data.problems.map(p => p.difficulty))], ["Hard", "Medium", "Easy"]);
  const first = data.problems[0];
  const check = new Date(first.due + "T12:00:00Z");
  const read = () => db.transaction(tx => readDashboard(tx, check));
  assert.deepEqual(dailyPlan(await read()).reviewsPending, [first]);
  await db.transaction(tx => save(tx, first, { revision: 1, grade: 3 }, check));
  const plan = dailyPlan(await read());
  assert.equal(plan.reviewsDone, 1);
  assert.equal(plan.newDone, 0);
  assert.equal(plan.reviewsDue, 0);
  await db.transaction(tx => save(tx, first, { revision: 2, deleteAttemptRevision: 2 }, check));
  assert.deepEqual(dailyPlan(await read()).reviewsPending, [first]);
});

test("new study continues from Valid Parentheses despite gaps, reviews and imports", async t => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const problem = (slug: string) => catalog.find(p => p.slug === slug)!;
  const day = (d: number) => new Date(Date.UTC(2026, 11, d, 15));
  const read = () => db.transaction(tx => readDashboard(tx, day(8)));
  const arrays = problem("group-anagrams");
  await db.transaction(tx => save(tx, arrays, { revision: 0, grade: 3 }, day(1)));
  await db.transaction(tx => markKnown(tx, [problem("top-k-frequent-elements")], day(2)));
  assert.equal(dailyPlan(await read()).explore[0].slug, "product-of-array-except-self");
  await db.transaction(tx => save(tx, problem("permutation-in-string"), { revision: 0, solution }, day(3)));
  await db.transaction(tx => save(tx, problem("valid-parentheses"), { revision: 0, grade: 3 }, day(4)));
  await db.transaction(tx => save(tx, arrays, { revision: 1, grade: 4, solution }, day(5)));
  await db.transaction(tx => markKnown(tx, [problem("binary-search")], day(6)));
  const data = await read();
  assert.equal(dailyPlan(data).explore[0].slug, "min-stack");
  assert.equal(exploreQueue({ ...data, settings: { ...data.settings, curriculum: "standard" } })[0].slug, "min-stack");
  await db.transaction(tx => save(tx, problem("min-stack"), { revision: 0, solution }, day(7)));
  assert.equal(dailyPlan(await read()).explore[0].slug, "evaluate-reverse-polish-notation");
});

test("separate imports avoid collisions, keep today’s new slot and move past two finished topics", async t => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const read = () => db.transaction(tx => readDashboard(tx, now));
  const first = catalog.find(p => p.topic === "Arrays & Hashing" && p.difficulty === "Medium")!;
  const middle = catalog.filter(p => ["Two Pointers", "Sliding Window"].includes(p.topic));
  await db.transaction(tx => markKnown(tx, [first, ...middle], now));
  const data = await read();
  assert.equal(dailyPlan(data).explore[0].topic, "Stack");
  assert.equal(dailyPlan(data).newRemaining, 1);
  const stack = catalog.filter(p => p.topic === "Stack" && p.difficulty === "Medium");
  await db.transaction(tx => markKnown(tx, stack.slice(1), now));
  const partial = await read();
  assert.equal(new Set(partial.problems.map(p => p.due)).size, partial.problems.length);
  assert.equal(dailyPlan(partial).explore[0].slug, stack[0].slug);
  await db.transaction(tx => markKnown(tx, [stack[0]], now));
  assert.equal(dailyPlan(await read()).explore[0].topic, "Binary Search");
  const remaining = catalog.filter(p => p.difficulty === "Medium" && p.topic !== "Arrays & Hashing");
  await db.transaction(tx => markKnown(tx, remaining, now));
  assert.equal(dailyPlan(await read()).explore[0].topic, "Arrays & Hashing");
});

test("dated ratings point to exact versions, with shared versions kept until the last link is deleted", async t => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const read = () => db.transaction(tx => readDetail(tx, problem, new Date("2026-11-05T14:00Z")));
  await db.transaction(tx => save(tx, problem, { revision: 0, grade: 2, solution }, now));
  const id = (await read()).solutions[0].id;
  await db.transaction(tx => save(tx, problem, { revision: 1, grade: 2, solution: { ...solution, code: "new code" } }, new Date("2026-11-03T14:00Z")));
  await db.transaction(tx => save(tx, problem, { revision: 2, grade: 2, solutionId: id }, new Date("2026-11-04T14:00Z")));
  const detail = await read();
  assert.deepEqual(detail.history.map(h => detail.solutions.find(s => s.id === h.solutionId)?.code), [solution.code, "new code", solution.code]);
  await db.transaction(tx => save(tx, problem, { revision: 3, bestId: id }));
  await db.transaction(tx => save(tx, problem, { revision: 4, deleteAttemptRevision: 1 }));
  assert.equal((await read()).bestId, id);
  await assert.rejects(db.transaction(tx => save(tx, problem, { revision: 5, deleteSolutionId: id })), ConflictError);
  await db.transaction(tx => save(tx, problem, { revision: 5, deleteAttemptRevision: 3 }));
  assert.equal((await read()).bestId, null);
  assert.deepEqual((await read()).solutions.map(s => s.code), ["new code"]);
  await db.transaction(tx => save(tx, problem, { revision: 6, solution }));
  const unlinked = (await read()).solutions[0].id;
  await db.transaction(tx => save(tx, problem, { revision: 7, deleteSolutionId: unlinked }));
  assert.deepEqual((await read()).solutions.map(s => s.code), ["new code"]);
});
