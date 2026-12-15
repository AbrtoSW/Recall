import assert from "node:assert/strict";
import { test } from "node:test";
import { cppExample } from "../src/lib/cpp";
import {
  buildTutorPrompt, offlineTutorReview, tutorRequest, tutorReview,
} from "../src/lib/tutor";

test("tutor request requires code or notes", () => {
  assert.throws(() => tutorRequest.parse({ code: "  ", notes: "", language: "C++" }));
  assert.equal(tutorRequest.parse({ code: "int x;", notes: "", language: "C++" }).code, "int x;");
});

test("tutor review schema accepts a solid empty-improvements payload", () => {
  const review = tutorReview.parse({
    score: 9,
    verdict: "solid",
    summary: "Matches the interview hash-set approach.",
    strengths: ["Correct early return", "Clear notes"],
    improvements: [],
    notesFeedback: null,
    comparedTo: {
      interview: "Equivalent to the one-pass set.",
      neetcode: "Same idea; insert-result check is a tiny style difference.",
    },
  });
  assert.equal(review.verdict, "solid");
  assert.deepEqual(review.improvements, []);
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
  }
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
  assert.notEqual(review.verdict, "solid");
  assert.ok(review.score <= 8);
  assert.ok(review.improvements.some(item => /interview pick/i.test(item)));
});
