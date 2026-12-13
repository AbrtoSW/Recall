import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { catalog } from "../src/lib/catalog";
import { cppExample } from "../src/lib/cpp";

test("every roadmap problem has its own explained C++ reference", () => {
  const sources = new Set<string>();
  for (const { slug } of catalog) {
    const example = cppExample(slug);
    assert.ok(example?.approach && example.time && example.space, slug);
    assert.match(example.code, /class \w+/, slug);
    sources.add(example.code);
  }
  assert.equal(sources.size, 150);
  assert.equal(cppExample("not-on-the-roadmap"), undefined);
  assert.equal(cppExample("constructor"), undefined);
});

// Only built-in examples are compiled here, never user submissions.
const cases: Record<string, string> = {
  "two-sum": "vector<int> v{3,3}; assert(Solution().twoSum(v,6) == vector<int>({0,1}));",
  "valid-parentheses": 'assert(!Solution().isValid("([)]"));',
  "product-of-array-except-self": "vector<int> v{2,0,3}; assert(Solution().productExceptSelf(v) == vector<int>({0,6,0}));",
  "longest-substring-without-repeating-characters": 'assert(Solution().lengthOfLongestSubstring("abba") == 2);',
  "trapping-rain-water": "vector<int> v{4,2,0,3,2,5}; assert(Solution().trap(v) == 9);",
  "median-of-two-sorted-arrays": "vector<int> a, b{1,4}; assert(Solution().findMedianSortedArrays(a,b) == 2.5);",
  "reverse-linked-list": "ListNode a(1), b(2); a.next=&b; assert(Solution().reverseList(&a)==&b && b.next==&a && !a.next);",
  "binary-tree-level-order-traversal": "TreeNode a(1), b(2); a.left=&b; assert(Solution().levelOrder(&a)==vector<vector<int>>({{1},{2}}));",
  "implement-trie-prefix-tree": 'Trie t; t.insert("apple"); assert(t.startsWith("app") && !t.search("app"));',
  "find-median-from-data-stream": "MedianFinder m; m.addNum(3); m.addNum(8); assert(m.findMedian()==5.5);",
  "n-queens": "assert(Solution().solveNQueens(4).size()==2);",
  "course-schedule": "vector<vector<int>> e{{0,1},{1,0}}; assert(!Solution().canFinish(2,e));",
  "network-delay-time": "vector<vector<int>> e{{1,2,1}}; assert(Solution().networkDelayTime(e,3,1)==-1);",
  "decode-ways": 'assert(Solution().numDecodings("101") == 1);',
  "regular-expression-matching": 'assert(Solution().isMatch("aab","c*a*b"));',
  "merge-intervals": "vector<vector<int>> v{{4,5},{1,4}}; assert(Solution().merge(v)==vector<vector<int>>({{1,5}}));",
  "maximum-subarray": "vector<int> v{-2,-1,-3}; assert(Solution().maxSubArray(v)==-1);",
  "multiply-strings": 'assert(Solution().multiply("99","99")=="9801");',
  "reverse-integer": "assert(Solution().reverse(1534236469)==0);",
};

test("compile all C++17 examples and run representative interview cases", {
  skip: spawnSync("g++", ["--version"]).status !== 0 && "requires g++",
}, t => {
  const dir = mkdtempSync(join(tmpdir(), "recall-cpp-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const program = join(dir, "examples");
  const input = `
    #include <bits/stdc++.h>
    using namespace std;
    struct ListNode { int val; ListNode* next = nullptr; ListNode(int v) : val(v) {} };
    struct TreeNode { int val; TreeNode *left=nullptr,*right=nullptr; TreeNode(int v) : val(v) {} };
    ${catalog.map(({ slug }, i) => `
      namespace problem${i} {
        ${slug === "clone-graph" ? "struct Node { int val; vector<Node*> neighbors; Node(int v) : val(v) {} };" : ""}
        ${slug === "copy-list-with-random-pointer" ? "struct Node { int val; Node *next=nullptr,*random=nullptr; Node(int v) : val(v) {} };" : ""}
        #line 1 "${slug}"
        ${cppExample(slug)!.code}
        void check() { ${cases[slug] ?? ""} }
      }`).join("\n")}
    int main() { ${catalog.map((_, i) => `problem${i}::check();`).join("\n")} }
  `;
  execFileSync("g++", ["-std=c++17", "-pedantic-errors", "-x", "c++", "-", "-o", program], { input });
  execFileSync(program, { timeout: 5000 });
});
