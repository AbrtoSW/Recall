import { catalog } from "../lib/catalog";
import { dayKey, LEGACY_RETENTION, studyDate } from "../lib/scheduler";
import type { Grade } from "../lib/types";
import type { Client } from "./connection";
import { save } from "./tracker";

const examples: {
  slug: string;
  reviews: [daysAgo: number, grade: Grade][];
  notes: string;
  code: string;
}[] = [
  {
    slug: "two-sum",
    reviews: [[35, 3], [30, 3]],
    notes: "Look up the complement before inserting the current index. That keeps [3, 3] valid without using the same element twice. O(n) time and space.",
    code: `class Solution:
    def twoSum(self, nums, target):
        seen = {}
        for i, value in enumerate(nums):
            complement = target - value
            if complement in seen:
                return [seen[complement], i]
            seen[value] = i`,
  },
  {
    slug: "valid-parentheses",
    reviews: [[12, 3], [9, 2]],
    notes: "A closing bracket must match the most recent opener. Remember to check the stack is empty at the end.",
    code: `class Solution:
    def isValid(self, s):
        pairs = {')': '(', ']': '[', '}': '{'}
        stack = []
        for char in s:
            if char not in pairs:
                stack.append(char)
            elif not stack or stack.pop() != pairs[char]:
                return False
        return not stack`,
  },
  {
    slug: "longest-substring-without-repeating-characters",
    reviews: [[4, 2], [3, 2]],
    notes: "Move the left edge past the previous occurrence, but never backwards. Test with 'abba'.",
    code: `class Solution:
    def lengthOfLongestSubstring(self, s):
        last = {}
        left = best = 0
        for right, char in enumerate(s):
            if char in last:
                left = max(left, last[char] + 1)
            best = max(best, right - left + 1)
            last[char] = right
        return best`,
  },
  {
    slug: "binary-tree-level-order-traversal",
    reviews: [[7, 2], [3, 2]],
    notes: "Take the queue length once per level. Children added during the loop belong to the next level.",
    code: `from collections import deque

class Solution:
    def levelOrder(self, root):
        queue = deque([root]) if root else deque()
        levels = []
        while queue:
            level = []
            for _ in range(len(queue)):
                node = queue.popleft()
                level.append(node.val)
                if node.left:
                    queue.append(node.left)
                if node.right:
                    queue.append(node.right)
            levels.append(level)
        return levels`,
  },
  {
    slug: "product-of-array-except-self",
    reviews: [[3, 2], [2, 2]],
    notes: "Write prefix products directly into the output, then multiply by a running suffix. No division, so zeros work too.",
    code: `class Solution:
    def productExceptSelf(self, nums):
        result = [1] * len(nums)
        prefix = suffix = 1
        for i, value in enumerate(nums):
            result[i] = prefix
            prefix *= value
        for i in reversed(range(len(nums))):
            result[i] *= suffix
            suffix *= nums[i]
        return result`,
  },
  {
    slug: "merge-intervals",
    // Hard is a 2-day floor when FSRS returns a sub-day interval.
    reviews: [[2, 2]],
    notes: "Sort by start. Only the last merged interval can overlap the next one. Touching endpoints count as an overlap.",
    code: `class Solution:
    def merge(self, intervals):
        merged = []
        for start, end in sorted(intervals):
            if merged and start <= merged[-1][1]:
                merged[-1][1] = max(merged[-1][1], end)
            else:
                merged.append([start, end])
        return merged`,
  },
];

export async function seedDemo(tx: Client, today = dayKey()) {
  // Historical examples used the original 90% schedule, including the four-day streak.
  if ((await tx.query("SELECT 1 FROM tracker_problems LIMIT 1")).rows.length) return;
  for (const { slug, reviews, code, notes } of examples) {
    const problem = catalog.find((p) => p.slug === slug);
    if (!problem) throw new Error(`Unknown example: ${slug}`);
    for (const [revision, [daysAgo, grade]] of reviews.entries()) {
      const solution = revision === reviews.length - 1 ? { code, notes, language: "Python" } : undefined;
      await save(tx, problem, { revision, grade, solution }, studyDate(today, -daysAgo), LEGACY_RETENTION);
    }
  }

  // Revisit the rest of the sample problems on their actual FSRS schedule.
  const starts = [83, 82, 80, 80, 76, 73, 72, 68, 67, 67, 66, 60, 58, 55, 54, 52, 52, 51,
    48, 47, 45, 42, 39, 34, 33, 33, 28, 27, 25, 21, 18, 16, 15, 12, 8, 7];
  const others = catalog.filter((p) =>
    p.difficulty !== "Hard" && !examples.some((example) => example.slug === p.slug));
  const restDay = dayKey(studyDate(today, -5));
  for (const [index, daysAgo] of starts.entries()) {
    const problem = others[index];
    let revision = 0;
    let date = studyDate(today, -daysAgo);
    while (true) {
      const grade = revision === 0 && index % 4 === 0 ? 2 : 3;
      const due = await save(tx, problem, { revision, grade }, date, LEGACY_RETENTION);
      if (!due || due > today) break;
      date = studyDate(due, due === restDay || due === today ? -1 : 0);
      revision++;
    }
  }
}
