import test from "node:test";
import assert from "node:assert/strict";
import { copiedSubmission, latestAccepted, submission } from "../src/lib/submission";
import { embedded } from "../src/db/connection";
import { migrate } from "../src/db/schema";
import { ConflictError, importAccepted, markKnown, readDetail } from "../src/db/tracker";
import { catalog } from "../src/lib/catalog";
import { acceptedLink } from "../src/lib/submission-links";

test("pick the first matching accepted link from a copied newest-first list", () => {
  const html = [
    '<a href="/problems/min-stack/submissions/9/">Wrong Answer</a>',
    '<a href="https://example.com/problems/min-stack/submissions/8/">Accepted</a>',
    '<a href="/problems/two-sum/submissions/7/">Accepted</a>',
    '<a href="/problems/min-stack/submissions/6/?x=1"><span>Accepted</span></a>',
    '<a href="/problems/min-stack/submissions/5/">Accepted</a>',
  ].join("");
  assert.equal(acceptedLink(html, "min-stack"), "https://leetcode.com/problems/min-stack/submissions/6/");
});

const problem = catalog.find(p => p.slug === "min-stack")!;
const entry = { slug: problem.slug, grade: 3, date: "2026-09-15", code: "class MinStack {}",
  language: "C++", accepted: true } as const;

test("select the latest accepted solution for this slug only, respecting New York dates", () => {
  const accepted = { titleSlug: "min-stack", statusDisplay: "Accepted", lang: "C++" };
  const result = latestAccepted([
    { ...accepted, timestamp: "2026-09-16T01:00:00Z", code: entry.code },
    { ...accepted, timestamp: "2026-09-17T01:00:00Z", statusDisplay: "Wrong Answer", code: "failed" },
    { ...accepted, timestamp: "2026-09-18T01:00:00Z", titleSlug: "two-sum", code: "other" },
    { ...accepted, timestamp: "2026-09-14T01:00:00Z", code: "old" },
  ], entry.slug);
  assert.equal(result?.date, entry.date);
  assert.equal(result?.code, entry.code);
  assert.equal(result?.language, entry.language);
});

test("selection removes controls and sequential line numbers, preserves Python indentation", () => {
  const text = "Accepted\nSubmitted at Sep 15, 2026\nCode\n·\nPython3\nCopy\n1 class MinStack:\n2     pass\nMore challenges\nUnrelated";
  assert.deepEqual(copiedSubmission(text), { code: "class MinStack:\n    pass", language: "Python3", date: entry.date });
  assert.equal(copiedSubmission("Accepted\n" + text), undefined);
  assert.equal(copiedSubmission("Runtime Error\n" + text), undefined);
  assert.equal(copiedSubmission("Accepted\nCode · C++\n1\n2\n3\nclass MinStack {};")?.code, "class MinStack {};");
});

test("extract only accepted detail text, keeping indentation", () => {
  const code = "class MinStack:\n    pass";
  const text = "Accepted\nSubmitted at Sep 15, 2026 14:20\nCode · Python3\n" + code;
  assert.deepEqual(copiedSubmission(text), { code, language: "Python3", date: entry.date });
  assert.equal(copiedSubmission(text.replace("Accepted", "Wrong Answer")), undefined);
  for (const patch of [{ grade: 5 }, { accepted: false }, { code: " " }, { date: "2026-02-30" }]) {
    assert.equal(submission.safeParse({ ...entry, ...patch }).success, false);
  }
});

test("import a dated solution with one linked rating, protect existing history and stagger checks", async t => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  const now = new Date("2026-12-24T15:00:00Z");
  const read = () => db.transaction(tx => readDetail(tx, problem, now));
  await db.transaction(tx => markKnown(tx, [problem], now));
  const before = await read();
  await db.transaction(tx => importAccepted(tx, problem, entry, now));
  const result = await read();
  assert.equal(result.due, before.due);
  assert.equal(result.history[0].grade, entry.grade);
  assert.equal(result.history[0].solutionId, result.solutions[0].id);
  assert.equal(result.solutions[0].createdAt.slice(0, 10), entry.date);
  assert.equal(result.solutions[0].code, entry.code);
  await assert.rejects(db.transaction(tx => importAccepted(tx, problem, entry, now)), ConflictError);
  assert.deepEqual(await read(), result);
  const second = catalog.find(p => p.slug === "group-anagrams")!;
  await db.transaction(tx => importAccepted(tx, second, { ...entry, slug: second.slug }, now));
  const another = await db.transaction(tx => readDetail(tx, second, now));
  assert.notEqual(another.due, result.due);
  assert.equal(another.imported, true);
});
