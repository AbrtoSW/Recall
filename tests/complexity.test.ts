import assert from "node:assert/strict";
import { test } from "node:test";
import {
  prettyComplexity, prettyComplexityInText, prettyComplexityPair,
} from "../src/lib/complexity";

test("prettyComplexity turns caret powers into superscripts", () => {
  assert.equal(prettyComplexity("O(n ^ 2)"), "O(n²)");
  assert.equal(prettyComplexity("O(n^2)"), "O(n²)");
  assert.equal(prettyComplexity("O(2 ^ n)"), "O(2ⁿ)");
  assert.equal(prettyComplexity("O(n ^ 3)"), "O(n³)");
  assert.equal(prettyComplexity("O(m ^ 2 * n)"), "O(m² · n)");
});

test("prettyComplexity turns products into middle dots", () => {
  assert.equal(prettyComplexity("O(m * n)"), "O(m · n)");
  assert.equal(prettyComplexity("O(V + E)"), "O(V + E)");
  assert.equal(prettyComplexity("O(n log n)"), "O(n log n)");
});

test("prettyComplexity leaves unicode forms alone", () => {
  assert.equal(prettyComplexity("O(n²)"), "O(n²)");
  assert.equal(prettyComplexity("O(n · 2ⁿ)"), "O(n · 2ⁿ)");
});

test("prettyComplexityPair and in-text helpers", () => {
  assert.equal(prettyComplexityPair("O(n ^ 2)", "O(1)"), "O(n²)/O(1)");
  assert.match(prettyComplexityInText("Prefer O(n ^ 2) over O(n)"), /O\(n²\)/);
});
