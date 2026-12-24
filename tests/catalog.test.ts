import assert from "node:assert/strict";
import test from "node:test";
import { catalog, matchKnown, problemSlug, search, titleFromSlug } from "../src/lib/catalog";
import { metadata, readUpdate, settingsPayload } from "../src/lib/request";
import { aimMinutes, elapsedLabel, parseElapsed, timerPhase } from "../src/lib/study";

test("pasted solves match only exact roadmap entries, once per problem", () => {
  assert.deepEqual(matchKnown([
    "20. Valid Parentheses", "valid-parentheses", "Two Sum II", "Min Stack",
    "https://leetcode.com/problems/product-of-array-except-self/submissions/123/",
    "https://example.org/problems/two-sum/", "outside-the-roadmap", "",
  ].join("\r\n")), {
    matched: ["valid-parentheses", "min-stack", "product-of-array-except-self"], unmatched: 3,
  });
});

test("150 unique roadmap entries resolve by title and canonical link", () => {
  assert.equal(new Set(catalog.map(p => p.slug)).size, 150);
  assert.equal(catalog.length, 150);
  for (const p of catalog) {
    assert.deepEqual(metadata.parse(p), p);
    assert.ok(search(p.title, catalog).includes(p));
    const url = `https://www.leetcode.com/problems/${p.slug}/description/?env=study#top`;
    assert.deepEqual(search(url, catalog), [p]);
  }
  assert.equal(search("two SUM", catalog)[0].slug, "two-sum");
  assert.equal(search("longest substring without repeating chars", catalog)[0]?.slug,
    "longest-substring-without-repeating-characters");
  assert.equal(search("longest repeating", catalog)[0]?.slug,
    "longest-repeating-character-replacement");
  assert.ok(search("longest repeating", catalog).some(p =>
    p.slug === "longest-substring-without-repeating-characters"));
  assert.deepEqual(
    search("longest substring without repeating characters", catalog).map(p => p.slug),
    ["longest-substring-without-repeating-characters"],
  );
  assert.equal(problemSlug("leetcode.com/problems/Two-Sum"), "two-sum");
  assert.equal(problemSlug("https://example.org/problems/two-sum/"), undefined);
  assert.equal(titleFromSlug("word-ladder-ii"), "Word Ladder II");
});

test("Mediums warn at 25 minutes and reach target at 30, other levels keep their targets", () => {
  assert.ok(catalog.filter(p => p.difficulty === "Medium").every(p => aimMinutes(p.slug, p.difficulty) === 30));
  assert.equal(timerPhase(1499, 30), "running");
  assert.equal(timerPhase(1500, 30), "warning");
  assert.equal(timerPhase(1800, 30), "target");
  assert.equal(timerPhase(0, 3), "running");
  assert.equal(elapsedLabel(1821), "30:21");
  assert.equal(parseElapsed("30:21"), 1821);
  assert.equal(parseElapsed("5:04"), 304);
  assert.equal(parseElapsed("120:59"), 7259);
  assert.equal(parseElapsed("0:00"), 0);
  for (const value of ["", "1:60", "-1:01", "12", "1:1", "3:12x"]) assert.equal(parseElapsed(value), null);
  assert.equal(aimMinutes("two-sum", "Easy"), 15);
  assert.equal(aimMinutes("minimum-window-substring", "Hard"), 30);
  assert.equal(aimMinutes("word-ladder", "Hard"), 45);
  const unlistedEasy = catalog.find(p => p.difficulty === "Easy" && aimMinutes(p.slug, p.difficulty) === 20);
  const unlistedMedium = catalog.find(p => p.difficulty === "Medium" && aimMinutes(p.slug, p.difficulty) === 30);
  const unlistedHard = catalog.find(p => p.difficulty === "Hard" && aimMinutes(p.slug, p.difficulty) === 40);
  assert.ok(unlistedEasy && unlistedMedium && unlistedHard);
  assert.equal(aimMinutes("custom-problem", "Easy"), 20);
  assert.equal(aimMinutes("custom-problem", "Medium"), 30);
  assert.equal(aimMinutes("custom-problem", "Hard"), 40);
});

test("writes require bounded JSON, a single valid action, and same-site protections", async () => {
  const request = (update: unknown, site?: string) => readUpdate(new Request("https://example.org", {
    method: "POST", headers: { "Content-Type": "application/json", ...(site ? { "Sec-Fetch-Site": site } : {}) },
    body: JSON.stringify({ problem: catalog[0], update }),
  }));
  const rating = { grade: 3, revision: 0 };
  for (const site of ["same-origin", "none", undefined]) {
    assert.deepEqual(await request(rating, site), { problem: catalog[0], update: rating });
  }
  assert.equal(await request(rating, "cross-site"), 403);
  assert.equal(await request(rating, "same-site"), 403);
  assert.equal(await request({ ...rating, bestId: null }), 400);
  assert.equal(await request({ ...rating, grade: 5 }), 400);
  assert.equal(await request({ ...rating, code: "a".repeat(524288) }), 413);
  const del = { revision: 1, deleteAttemptRevision: 1 };
  assert.deepEqual(await request(del), { problem: catalog[0], update: del });
  assert.equal(await request({ revision: 0, deleteAttemptRevision: 1 }), 400);
  assert.equal(await request({ ...del, grade: 3 }), 400);
  assert.equal(await request({ ...del, bestId: null }), 400);
  const timed = { revision: 1, grade: 2, mode: "full_code", durationSeconds: 120 };
  assert.deepEqual(await request(timed), { problem: catalog[0], update: timed });
  const solution = { code: "return 1;", language: "C++", notes: "" };
  const save = { revision: 0, solution, mode: "full_code", durationSeconds: 421 };
  assert.deepEqual(await request(save), { problem: catalog[0], update: save });
  assert.equal(await request({ ...save, isUnseen: true }), 400);
  const edit = { revision: 1, solution, editSolutionId: crypto.randomUUID() };
  assert.deepEqual(await request(edit), { problem: catalog[0], update: edit });
  assert.deepEqual(await request({ ...edit, grade: 2 }), { problem: catalog[0], update: { ...edit, grade: 2 } });
  for (const invalid of [{ revision: 0 }, { solution: undefined }, { bestId: null },
    { solutionId: edit.editSolutionId }, { editSolutionId: "invalid" }, { mode: "full_code", durationSeconds: 4 }]) {
    assert.equal(await request({ ...edit, ...invalid }), 400);
  }
  assert.equal(await request({ ...timed, durationSeconds: -1 }), 400);
  assert.equal(await request({ ...timed, mode: "mental" }), 400);
  assert.equal(await request({ ...timed, status: "suspended" }), 400);
  assert.equal(await request({ ...timed, deleteSolutionId: crypto.randomUUID() }), 400);
  assert.equal(await request({ ...rating, mode: "full_code" }), 400);
  const settings = { desiredRetention: 0.82, reviewOnlyThreshold: 5, curriculum: "standard" };
  assert.deepEqual(settingsPayload.parse(settings), settings);
  assert.ok(!settingsPayload.safeParse({ ...settings, desiredRetention: 0.79 }).success);
  assert.ok(!settingsPayload.safeParse({ ...settings, desiredRetention: 0.86 }).success);
  assert.ok(!settingsPayload.safeParse({ ...settings, reviewOnlyThreshold: 0 }).success);
});
