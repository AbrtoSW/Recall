import assert from "node:assert/strict";
import { test } from "node:test";
import { cppExample } from "../src/lib/cpp";
import { embedded } from "../src/db/connection";
import { migrate } from "../src/db/schema";
import { seedDemo } from "../src/db/demo";
import { readDashboard, readDetail } from "../src/db/tracker";
import {
  buildTutorPrompt, detectUsed, offlineTutorReview, reviewWithTutor, tutorRequest, tutorReview,
} from "../src/lib/tutor";

const used = {
  approach: "One-pass hash set",
  pattern: "Hash Set",
  time: "O(n)",
  space: "O(n)",
};

test("tutor stays offline even with provider configuration and prepares a manual ChatGPT prompt", t => {
  const fetch = t.mock.method(globalThis, "fetch", () => { throw new Error("Unexpected request"); });
  const old = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "unused-test-value";
  try {
    const example = cppExample("two-sum")!;
    const result = reviewWithTutor({ example, title: "Two Sum", slug: "two-sum", difficulty: "Easy",
      language: "C++", code: example.code, notes: "Look up the complement" });
    assert.equal(fetch.mock.callCount(), 0);
    assert.equal(result.model, "offline");
    assert.match(result.chatPrompt, /Look up the complement/);
    assert.equal(result.review.verdict, "solid");
    assert.match(result.notice.message, /estimates/);
  } finally {
    if (old === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = old;
  }
});

test("inline feedback explains the selected code and distinguishes the order of map operations", () => {
  const check = (body: string) => reviewWithTutor({
    title: "Two Sum", slug: "two-sum", example: cppExample("two-sum"), language: "Python",
    difficulty: "Easy", notes: "", code: "seen = {}\nfor i, x in enumerate(nums):\n    complement = target - x\n" + body,
  }).review;
  const good = check("    if complement in seen: return [seen[complement], i]\n    seen[x] = i");
  const risky = check("    seen[x] = i\n    if complement in seen: return [seen[complement], i]");
  assert.match(good.evidence!, /target - x/);
  assert.match(good.reasoning!, /before recording/);
  assert.match(risky.reasoning!, /match itself/);
  assert.ok(good.score > risky.score);
});

test("offline comparison avoids stock-trading labels on an unrelated window and avoids guessing from empty code", () => {
  const window = offlineTutorReview({ code: "while (left < right) { left++; }", notes: "" });
  assert.doesNotMatch(window.used.approach, /buy|sell/i);
  assert.equal(offlineTutorReview({ code: "return 1", notes: "" }).used.time, "unclear");
  const notes = offlineTutorReview({ code: "", notes: "O(n) time with a hash set" });
  assert.match(notes.summary, /Notes only/);
});

test("offline comparisons recognize the six Python demo implementations", async t => {
  const db = await embedded();
  t.after(() => db.close());
  await migrate(db);
  await db.transaction(async tx => {
    const now = new Date("2026-11-04T12:00Z");
    await seedDemo(tx, "2026-11-04");
    const { problems } = await readDashboard(tx, now);
    const saved = problems.filter(p => p.versions);
    assert.equal(saved.length, 6);
    for (const p of saved) {
      const { solutions } = await readDetail(tx, p, now);
      const example = cppExample(p.slug)!;
      const { used } = offlineTutorReview({ ...solutions[0], example });
      assert.equal(used.pattern, example.pattern, p.slug);
      assert.equal(used.time, p.slug === "merge-intervals" ? "O(n log n)" : "O(n)", p.slug);
      if (p.slug === "merge-intervals") assert.equal(used.space, "O(n)");
    }
  });
});

test("tutor request requires code or notes", () => {
  assert.throws(() => tutorRequest.parse({ code: "  ", notes: "", language: "C++" }));
  assert.equal(tutorRequest.parse({ code: "int x;", notes: "", language: "C++" }).code, "int x;");
});

test("tutor review schema accepts a solid empty-improvements payload", () => {
  const review = tutorReview.parse({
    score: 9,
    verdict: "solid",
    solutionQuality: "good",
    focusInterview: false,
    summary: "Matches the interview hash-set approach.",
    used,
    strengths: ["Correct early return", "Clear notes"],
    improvements: [],
    notesFeedback: null,
    comparedTo: {
      interview: "Interview: Hash set · O(n)/O(n)",
      neetcode: "NeetCode: Hash Set · O(n)/O(n)",
    },
  });
  assert.equal(review.verdict, "solid");
  assert.deepEqual(review.improvements, []);
  assert.equal(review.used.pattern, "Hash Set");
  assert.equal(review.solutionQuality, "good");
  assert.equal(review.focusInterview, false);
});

test("prompt includes both interview and NeetCode references when available", () => {
  const example = cppExample("contains-duplicate");
  assert.ok(example);
  const prompt = buildTutorPrompt({
    title: "Contains Duplicate",
    slug: "contains-duplicate",
    difficulty: "Easy",
    topic: "Arrays & Hashing",
    language: "C++",
    code: example.code,
    notes: "hash set once",
    example,
  });
  assert.match(prompt, /Interview pick/);
  assert.match(prompt, /NeetCode 150 adaptation/);
  assert.match(prompt, /0217-contains-duplicate\.cpp/);
  assert.match(prompt, /hash set once/);
});

test("offline tutor stays quiet when the learner matches a reference", () => {
  const example = cppExample("contains-duplicate");
  assert.ok(example);
  const review = offlineTutorReview({
    code: example.code,
    notes: "O(n) time, O(n) space with a hash set",
    example,
  });
  assert.equal(review.verdict, "solid");
  assert.deepEqual(review.improvements, []);
  assert.ok(review.used.approach);
  assert.ok(review.used.pattern);
  assert.match(review.used.time, /O\(/);
  assert.match(review.used.space, /O\(/);
});

test("offline tutor treats equivalent two-sum hash maps as solid", () => {
  const example = cppExample("two-sum");
  assert.ok(example);
  for (const code of [
    `class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int,int> seen;
        for (int i = 0; i < (int)nums.size(); ++i) {
            auto it = seen.find(target - nums[i]);
            if (it != seen.end()) return {it->second, i};
            seen.emplace(nums[i], i);
        }
        return {};
    }
};`,
    `class Solution:
    def twoSum(self, nums, target):
        seen = {}
        for i, value in enumerate(nums):
            complement = target - value
            if complement in seen:
                return [seen[complement], i]
            seen[value] = i`,
  ]) {
    const review = offlineTutorReview({
      code,
      notes: "O(n) time O(n) space",
      example,
    });
    assert.equal(review.verdict, "solid");
    assert.deepEqual(review.improvements, []);
    assert.match(review.used.pattern, /Hash Map/i);
  }
});

test("offline tutor scores rain-water interview match 9 even without Big-O notes", () => {
  const example = cppExample("trapping-rain-water");
  assert.ok(example);
  // Same two-pointer running-maxima family; renamed ints / wording.
  const review = offlineTutorReview({
    code: `class Solution {
public:
    int trap(vector<int>& height) {
        int l = 0, r = (int)height.size() - 1;
        int maxL = 0, maxR = 0, ans = 0;
        while (l <= r) {
            maxL = max(maxL, height[l]);
            maxR = max(maxR, height[r]);
            if (maxL <= maxR) {
                ans += maxL - height[l];
                ++l;
            } else {
                ans += maxR - height[r];
                --r;
            }
        }
        return ans;
    }
};`,
    notes: "two pointers running max",
    example,
  });
  assert.equal(review.verdict, "solid");
  assert.ok(review.score >= 9);
  assert.deepEqual(review.improvements, []);
  assert.equal(review.focusInterview, false);
  assert.match(review.used.pattern, /Two Pointers/i);
});

test("offline tutor does not give solid for a correct non-interview stock approach", () => {
  const example = cppExample("best-time-to-buy-and-sell-stock");
  assert.ok(example);
  // NeetCode Two Pointers framing — valid O(n), but not the interview min-buy DP pick.
  const review = offlineTutorReview({
    code: `class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int l = 0, r = 1, maxP = 0;
        while (r < prices.size()) {
            if (prices[l] < prices[r])
                maxP = max(maxP, prices[r] - prices[l]);
            else
                l = r;
            ++r;
        }
        return maxP;
    }
};`,
    notes: "O(n) time O(1) space two pointers",
    example,
  });
  assert.equal(review.verdict, "minor_gaps");
  assert.ok(review.score >= 6 && review.score <= 8);
  assert.ok(review.improvements.some(item => /interview pick/i.test(item)));
  assert.equal(review.used.pattern, "Two Pointers");
  assert.match(review.used.approach, /two pointers/i);
  assert.equal(review.used.time, "O(n)");
  assert.equal(review.used.space, "O(1)");
  assert.match(review.summary, /Two Pointers/);
  assert.equal(review.solutionQuality, "good");
  assert.equal(review.focusInterview, true);
});

test("detectUsed never returns Custom/unclear for nested loops", () => {
  const used = detectUsed(
    normalizeForDetect(`class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int best = 0;
        for (int i = 0; i < prices.size(); ++i)
            for (int j = i + 1; j < prices.size(); ++j)
                best = max(best, prices[j] - prices[i]);
        return best;
    }
};`),
    "tried nested loops",
    cppExample("best-time-to-buy-and-sell-stock") ?? undefined,
  );
  assert.doesNotMatch(used.approach, /custom|unclear/i);
  assert.doesNotMatch(used.pattern, /other|unknown/i);
  assert.equal(used.pattern, "Brute Force");
});

function normalizeForDetect(code: string) {
  return code.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ").trim().toLowerCase();
}
