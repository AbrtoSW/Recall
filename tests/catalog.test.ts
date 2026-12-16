import assert from "node:assert/strict";
import test from "node:test";
import { catalog, problemSlug, search, titleFromSlug } from "../src/lib/catalog";
import { metadata, readUpdate } from "../src/lib/request";
import { aimMinutes } from "../src/lib/study";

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

test("aim minutes use Grind 75 targets when listed and difficulty defaults otherwise", () => {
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
});
