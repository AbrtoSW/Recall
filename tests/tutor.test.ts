import assert from "node:assert/strict";
import { test } from "node:test";
import { cppExample } from "../src/lib/cpp";
import {
  buildTutorPrompt, detectUsed, offlineTutorReview, tutorRequest, tutorReview,
} from "../src/lib/tutor";

const used = {
  approach: "One-pass hash set",
  pattern: "Hash Set",
  time: "O(n)",
  space: "O(n)",
};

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
