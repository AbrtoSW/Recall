import type { Difficulty } from "./types";

/** Solo-attempt targets from Grind 75, for problems that also appear in NeetCode 150. */
const grindMinutes: Record<string, number> = {
  "two-sum": 15,
  "valid-parentheses": 20,
  "merge-two-sorted-lists": 20,
  "best-time-to-buy-and-sell-stock": 20,
  "valid-palindrome": 15,
  "invert-binary-tree": 15,
  "valid-anagram": 15,
  "binary-search": 15,
  "lowest-common-ancestor-of-a-binary-search-tree": 20,
  "balanced-binary-tree": 15,
  "linked-list-cycle": 20,
  "climbing-stairs": 20,
  "reverse-linked-list": 20,
  "diameter-of-binary-tree": 30,
  "maximum-depth-of-binary-tree": 15,
  "contains-duplicate": 15,
  "maximum-subarray": 20,
  "insert-interval": 25,
  "k-closest-points-to-origin": 30,
  "longest-substring-without-repeating-characters": 30,
  "3sum": 30,
  "binary-tree-level-order-traversal": 20,
  "clone-graph": 25,
  "evaluate-reverse-polish-notation": 30,
  "course-schedule": 30,
  "implement-trie-prefix-tree": 35,
  "coin-change": 25,
  "product-of-array-except-self": 30,
  "min-stack": 20,
  "validate-binary-search-tree": 20,
  "number-of-islands": 25,
  "rotting-oranges": 30,
  "search-in-rotated-sorted-array": 30,
  "combination-sum": 30,
  permutations: 30,
  "merge-intervals": 30,
  "time-based-key-value-store": 35,
  "word-break": 30,
  "partition-equal-subset-sum": 30,
  "spiral-matrix": 25,
  subsets: 30,
  "binary-tree-right-side-view": 20,
  "longest-palindromic-substring": 25,
  "unique-paths": 20,
  "construct-binary-tree-from-preorder-and-inorder-traversal": 25,
  "container-with-most-water": 35,
  "letter-combinations-of-a-phone-number": 30,
  "word-search": 30,
  "task-scheduler": 35,
  "lru-cache": 30,
  "kth-smallest-element-in-a-bst": 25,
  "minimum-window-substring": 30,
  "serialize-and-deserialize-binary-tree": 40,
  "trapping-rain-water": 35,
  "find-median-from-data-stream": 30,
  "word-ladder": 45,
  "merge-k-sorted-lists": 30,
  "largest-rectangle-in-histogram": 35,
};

const difficultyMinutes: Record<Difficulty, number> = {
  Easy: 20,
  Medium: 30,
  Hard: 40,
};

export function aimMinutes(slug: string, difficulty: Difficulty) {
  if (difficulty === "Medium") return 30;
  return grindMinutes[slug] ?? difficultyMinutes[difficulty];
}

export function elapsedLabel(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
}

export function parseElapsed(value: string) {
  const match = /^(\d{1,6}):([0-5]\d)$/.exec(value.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function timerPhase(seconds: number, targetMinutes: number) {
  if (seconds >= targetMinutes * 60) return "target";
  return targetMinutes > 5 && seconds >= (targetMinutes - 5) * 60 ? "warning" : "running";
}
