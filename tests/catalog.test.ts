import assert from "node:assert/strict";
import test from "node:test";
import { catalog, problemSlug, search, titleFromSlug } from "../src/lib/catalog";
import { metadata, readUpdate } from "../src/lib/request";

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
  assert.equal(problemSlug("leetcode.com/problems/Two-Sum"), "two-sum");
  assert.equal(problemSlug("https://example.org/problems/two-sum/"), undefined);
  assert.equal(titleFromSlug("word-ladder-ii"), "Word Ladder II");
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
