import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { catalog } from "../src/lib/catalog";
import {
  approachCompareNote, buildApproachOptions, cppExample, interviewWhy,
} from "../src/lib/cpp";

test("approachCompareNote marks rain-water interview vs NeetCode as minor", () => {
  const example = cppExample("trapping-rain-water")!;
  const rows = buildApproachOptions(example);
  const interview = rows.find(row => row.key === "interview")!;
  const neet = rows.find(row => row.key !== "interview")!;
  const note = approachCompareNote(interview, neet, example)!;
  assert.match(note.headline, /isn.?t important|prefer/i);
  assert.ok(note.detail.length > 20);
  assert.ok(note.mechanics);
});

test("approachCompareNote prefers interview when stock patterns differ", () => {
  const example = cppExample("best-time-to-buy-and-sell-stock")!;
  const rows = buildApproachOptions(example);
  const interview = rows.find(row => row.key === "interview")!;
  const other = rows.find(row => row.key !== "interview" && (row.pattern || "") !== interview.pattern)
    ?? rows.find(row => row.key !== "interview")!;
  const note = approachCompareNote(interview, other, example)!;
  if ((interview.pattern || "").toLowerCase() !== (other.pattern || "").toLowerCase()) {
    assert.match(note.headline, /prefer/i);
    assert.match(note.detail, /interview|recruiters|default/i);
  } else {
    assert.match(note.headline, /isn.?t important|prefer/i);
  }
});

test("interviewWhy explains algorithm merit for stock", () => {
  const stock = cppExample("best-time-to-buy-and-sell-stock")!;
  const why = interviewWhy(stock);
  assert.match(why.headline, /interview pick/i);
  assert.ok(why.reasons.length >= 2);
  assert.ok(why.reasons.some(reason => /cheapest buy|min buy|one pass|Dynamic Programming/i.test(reason)));
  assert.ok(why.reasons.some(reason => /Interviewers expect|recruiters|optimal/i.test(reason)));
  assert.ok(why.reasons.some(reason => /Two Pointers|Brute Force/i.test(reason)));
  assert.ok(!why.reasons.some(reason => /NeetCode Best|Best match/i.test(reason)));
});

test("every roadmap problem compares an interview pick with its NeetCode C++ reference", () => {
  const sources = new Set<string>();
  for (const { slug } of catalog) {
    const example = cppExample(slug);
    assert.ok(example?.approach && example.neetcode?.comparison, slug);
    assert.match(example.neetcode.file, /^\d{4}-[\w-]+\.cpp$/i, slug);
    assert.equal(example.neetcode.file.slice(5, -4).toLowerCase(), slug);
    sources.add(example.neetcode.file);
    assert.ok(cases[slug], `Missing C++ case for ${slug}`);
    for (const solution of [example, example.neetcode]) {
      assert.ok(solution.name && solution.time && solution.space, slug);
      assert.match(solution.code, /class \w+/, slug);
    }
    const approaches = example.neetcode.approaches ?? [];
    assert.ok(approaches.length >= 1, slug);
    assert.equal(approaches.filter(item => item.best).length, 1, slug);
    const best = approaches.find(item => item.best)!;
    assert.ok(best.pattern, slug);
    assert.equal(example.neetcode.pattern, best.pattern, slug);
    assert.equal(example.neetcode.code, best.code, slug);
    const choices = buildApproachOptions(example);
    assert.deepEqual(choices.map(row => row.code), [example.code, best.code]);
    assert.ok(example.pattern, slug);
    // Interview pick may match NeetCode Best or intentionally differ when
    // another algorithm is clearer for interviews.
    assert.match(example.neetcode.comparison, /./, slug);
  }
  const stock = cppExample("best-time-to-buy-and-sell-stock")!;
  assert.equal(stock.pattern, "Dynamic Programming");
  assert.match(stock.name, /min-buy|DP|Dynamic/i);
  assert.match(stock.code, /min_buy|minBuy|cheapest/);
  assert.match(stock.neetcode.comparison, /Dynamic Programming/);
  assert.equal(sources.size, 150);
  assert.equal(cppExample("not-on-the-roadmap"), undefined);
  assert.equal(cppExample("constructor"), undefined);
});

// Only built-in examples are compiled here, never user submissions.
const cases: Record<string, string> = {
  "contains-duplicate": "vector<int> v{-4,8,-4}; assert(Solution().containsDuplicate(v));",
  "valid-anagram": 'assert(!Solution().isAnagram("abb","aba"));',
  "two-sum": "vector<int> v{3,3}; assert(Solution().twoSum(v,6) == vector<int>({0,1}));",
  "group-anagrams": 'vector<string> v{"tan","ant","nat"}; auto g=Solution().groupAnagrams(v); assert(g.size()==1 && g[0].size()==3);',
  "top-k-frequent-elements": "vector<int> v{4,3,4}; assert(Solution().topKFrequent(v,1)==vector<int>{4});",
  "product-of-array-except-self": "vector<int> v{2,0,3}; assert(Solution().productExceptSelf(v) == vector<int>({0,6,0}));",
  "valid-sudoku": `vector<vector<char>> v(9,vector<char>(9,'.')); v[0][0]=v[2][1]='4'; assert(!Solution().isValidSudoku(v));`,
  "encode-and-decode-strings": 'Codec c; vector<string> v{"","#3","!",""}; assert(c.decode(c.encode(v))==v);',
  "longest-consecutive-sequence": "vector<int> v{2,1,2,3,7}; assert(Solution().longestConsecutive(v)==3);",
  "valid-palindrome": 'assert(Solution().isPalindrome("No lemon, no melon."));',
  "two-sum-ii-input-array-is-sorted": "vector<int> v{-4,1,2}; assert(Solution().twoSum(v,-2)==vector<int>({1,3}));",
  "3sum": "vector<int> v(4); assert(Solution().threeSum(v)==vector<vector<int>>({{0,0,0}}));",
  "container-with-most-water": "vector<int> v{1,3,1,3}; assert(Solution().maxArea(v)==6);",
  "trapping-rain-water": "vector<int> v{4,2,0,3,2,5}; assert(Solution().trap(v) == 9);",
  "best-time-to-buy-and-sell-stock": "vector<int> v{9,8,3}; assert(Solution().maxProfit(v)==0);",
  "longest-substring-without-repeating-characters": 'assert(Solution().lengthOfLongestSubstring("abba") == 2);',
  "longest-repeating-character-replacement": 'assert(Solution().characterReplacement("AABABBA",1)==4);',
  "permutation-in-string": 'assert(Solution().checkInclusion("abb","xbab"));',
  "minimum-window-substring": 'assert(Solution().minWindow("AAACB","AAC")=="AAC");',
  "sliding-window-maximum": "vector<int> v{3,3,1,0}; assert(Solution().maxSlidingWindow(v,2)==vector<int>({3,3,1}));",
  "valid-parentheses": 'assert(!Solution().isValid("([)]"));',
  "min-stack": "MinStack s; s.push(1); s.push(-3); s.push(-3); s.pop(); assert(s.getMin()==-3); s.pop(); assert(s.top()==1);",
  "evaluate-reverse-polish-notation": 'vector<string> v{"-7","3","/"}; assert(Solution().evalRPN(v)==-2);',
  "generate-parentheses": "assert(Solution().generateParenthesis(3).size()==5);",
  "daily-temperatures": "vector<int> v{70,70,75}; assert(Solution().dailyTemperatures(v)==vector<int>({2,1,0}));",
  "car-fleet": "vector<int> p{4,2},s{1,2}; assert(Solution().carFleet(6,p,s)==1);",
  "largest-rectangle-in-histogram": "vector<int> v{2,1,5,6,2,3}; assert(Solution().largestRectangleArea(v)==10);",
  "binary-search": "vector<int> v{1,4,7}; assert(Solution().search(v,3)==-1);",
  "search-a-2d-matrix": "vector<vector<int>> v{{1,2},{4,5}}; assert(Solution().searchMatrix(v,4));",
  "koko-eating-bananas": "vector<int> v{3,6,7,11}; assert(Solution().minEatingSpeed(v,8)==4);",
  "find-minimum-in-rotated-sorted-array": "vector<int> v{4,5,2}; assert(Solution().findMin(v)==2);",
  "search-in-rotated-sorted-array": "vector<int> v{4,5,2,3}; assert(Solution().search(v,2)==2);",
  "time-based-key-value-store": 'TimeMap m; m.set("x","a",2); m.set("x","b",4); assert(m.get("x",1)=="" && m.get("x",3)=="a");',
  "median-of-two-sorted-arrays": "vector<int> a, b{1,4}; assert(Solution().findMedianSortedArrays(a,b) == 2.5);",

  "reverse-linked-list": "ListNode a(1), b(2); a.next=&b; assert(Solution().reverseList(&a)==&b && b.next==&a && !a.next);",
  "merge-two-sorted-lists": "ListNode a(3),b(2); auto p=Solution().mergeTwoLists(&a,&b); assert(p->val==2 && p->next->val==3);",
  "reorder-list": "ListNode a(1),b(2),c(3); a.next=&b; b.next=&c; Solution().reorderList(&a); assert(a.next==&c && c.next==&b && !b.next);",
  "remove-nth-node-from-end-of-list": "ListNode a(1); assert(!Solution().removeNthFromEnd(&a,1));",
  "copy-list-with-random-pointer": "Node a(5); a.random=&a; auto p=Solution().copyRandomList(&a); assert(p!=&a && p->random==p && !a.next);",
  "add-two-numbers": "ListNode a(9),b(9); auto p=Solution().addTwoNumbers(&a,&b); assert(p->val==8 && p->next->val==1);",
  "linked-list-cycle": "ListNode a(1); a.next=&a; assert(Solution().hasCycle(&a));",
  "find-the-duplicate-number": "vector<int> v{1,3,2,2}; assert(Solution().findDuplicate(v)==2);",
  "lru-cache": "LRUCache c(2); c.put(1,7); c.put(2,9); assert(c.get(1)==7); c.put(3,8); assert(c.get(2)==-1);",
  "merge-k-sorted-lists": "ListNode a(5),b(2); vector<ListNode*> v{&a,nullptr,&b}; auto p=Solution().mergeKLists(v); assert(p->val==2 && p->next->val==5);",
  "reverse-nodes-in-k-group": "ListNode a(1),b(2),c(3); a.next=&b; b.next=&c; assert(Solution().reverseKGroup(&a,2)==&b && b.next==&a && a.next==&c);",
  "invert-binary-tree": "TreeNode a(1),b(2); a.left=&b; auto p=Solution().invertTree(&a); assert(p->right->val==2 && !p->left);",
  "maximum-depth-of-binary-tree": "TreeNode a(1),b(2); a.right=&b; assert(Solution().maxDepth(&a)==2);",
  "diameter-of-binary-tree": "TreeNode a(1),b(2),c(3); a.left=&b; a.right=&c; assert(Solution().diameterOfBinaryTree(&a)==2);",
  "balanced-binary-tree": "TreeNode a(1),b(2),c(3); a.left=&b; b.right=&c; assert(!Solution().isBalanced(&a));",
  "same-tree": "TreeNode a(1),b(1),c(2); b.right=&c; assert(!Solution().isSameTree(&a,&b));",
  "subtree-of-another-tree": "TreeNode a(1),b(1),c(1); a.right=&b; assert(Solution().isSubtree(&a,&c));",
  "lowest-common-ancestor-of-a-binary-search-tree": "TreeNode a(2),b(1),c(3); a.left=&b; a.right=&c; assert(Solution().lowestCommonAncestor(&a,&b,&c)==&a);",
  "binary-tree-level-order-traversal": "TreeNode a(1), b(2); a.left=&b; assert(Solution().levelOrder(&a)==vector<vector<int>>({{1},{2}}));",
  "binary-tree-right-side-view": "TreeNode a(1),b(2); a.left=&b; assert(Solution().rightSideView(&a)==vector<int>({1,2}));",
  "count-good-nodes-in-binary-tree": "TreeNode a(3),b(3); a.left=&b; assert(Solution().goodNodes(&a)==2);",
  "validate-binary-search-tree": "TreeNode a(5),b(7),c(4); a.right=&b; b.left=&c; assert(!Solution().isValidBST(&a));",
  "kth-smallest-element-in-a-bst": "TreeNode a(5),b(2); a.left=&b; assert(Solution().kthSmallest(&a,2)==5);",
  "construct-binary-tree-from-preorder-and-inorder-traversal": "vector<int> p{5,2,6},i{2,5,6}; auto t=Solution().buildTree(p,i); assert(t->left->val==2 && t->right->val==6);",
  "binary-tree-maximum-path-sum": "TreeNode a(-5),b(-2); a.left=&b; assert(Solution().maxPathSum(&a)==-2);",
  "serialize-and-deserialize-binary-tree": "TreeNode a(-1),b(2); a.right=&b; Codec c; auto p=c.deserialize(c.serialize(&a)); assert(!p->left && p->val==-1 && p->right->val==2);",
  "implement-trie-prefix-tree": 'Trie t; t.insert("apple"); assert(t.startsWith("app") && !t.search("app"));',
  "design-add-and-search-words-data-structure": 'WordDictionary d; d.addWord("ant"); assert(d.search(".n.") && !d.search("an"));',
  "word-search-ii": `vector<vector<char>> b{{'a','b'}}; vector<string> w{"ab","aba"}; assert(Solution().findWords(b,w)==vector<string>{"ab"});`,

  "kth-largest-element-in-a-stream": "vector<int> v{4,3}; KthLargest k(2,v); assert(k.add(2)==3 && k.add(5)==4);",
  "last-stone-weight": "vector<int> v{2,5,3}; assert(Solution().lastStoneWeight(v)==0);",
  "k-closest-points-to-origin": "vector<vector<int>> v{{1,-1},{3,0}}; assert(Solution().kClosest(v,1)==vector<vector<int>>({{1,-1}}));",
  "kth-largest-element-in-an-array": "vector<int> v{1,2,2}; assert(Solution().findKthLargest(v,2)==2);",
  "task-scheduler": `vector<char> v{'A','B','A','B'}; assert(Solution().leastInterval(v,2)==5);`,
  "design-twitter": "Twitter t; t.postTweet(2,3); t.follow(1,2); assert(t.getNewsFeed(1)==vector<int>{3}); t.unfollow(1,2); assert(t.getNewsFeed(1).empty());",
  "find-median-from-data-stream": "MedianFinder m; m.addNum(3); m.addNum(8); assert(m.findMedian()==5.5);",
  subsets: "vector<int> v{2,3,4}; assert(Solution().subsets(v).size()==8);",
  "combination-sum": "vector<int> v{2,3,5}; assert(Solution().combinationSum(v,8).size()==3);",
  permutations: "vector<int> v{2,3,4}; assert(Solution().permute(v).size()==6);",
  "subsets-ii": "vector<int> v{2,3,3}; assert(Solution().subsetsWithDup(v).size()==6);",
  "combination-sum-ii": "vector<int> v{2,2,3,5}; assert(Solution().combinationSum2(v,5).size()==2);",
  "word-search": `vector<vector<char>> b{{'a','b'}}; assert(!Solution().exist(b,"aba"));`,
  "palindrome-partitioning": 'assert(Solution().partition("aab").size()==2);',
  "letter-combinations-of-a-phone-number": 'assert(Solution().letterCombinations("79").size()==16);',
  "n-queens": "assert(Solution().solveNQueens(4).size()==2);",
  "number-of-islands": `vector<vector<char>> g{{'0','1'},{'1','0'}}; assert(Solution().numIslands(g)==2);`,
  "clone-graph": "Node a(1),b(2); a.neighbors={&b}; b.neighbors={&a}; auto p=Solution().cloneGraph(&a); assert(p!=&a && p->neighbors[0]!=&b && p->neighbors[0]->neighbors[0]==p);",
  "max-area-of-island": "vector<vector<int>> g{{0,1},{1,1}}; assert(Solution().maxAreaOfIsland(g)==3);",
  "pacific-atlantic-water-flow": "vector<vector<int>> g{{1,1},{1,1}}; assert(Solution().pacificAtlantic(g).size()==4);",
  "surrounded-regions": `vector<vector<char>> g(3,vector<char>(3,'X')); g[1][1]='O'; Solution().solve(g); assert(g[1][1]=='X');`,
  "rotting-oranges": "vector<vector<int>> g{{2,1},{0,1}}; assert(Solution().orangesRotting(g)==2);",
  "walls-and-gates": "vector<vector<int>> g{{0,-1},{INT_MAX,INT_MAX}}; Solution().wallsAndGates(g); assert(g[1][1]==2);",
  "course-schedule": "vector<vector<int>> e{{0,1},{1,0}}; assert(!Solution().canFinish(2,e));",
  "course-schedule-ii": "vector<vector<int>> e{{1,0}}; assert(Solution().findOrder(2,e)==vector<int>({0,1}));",
  "redundant-connection": "vector<vector<int>> e{{1,2},{1,3},{2,3}}; assert(Solution().findRedundantConnection(e)==vector<int>({2,3}));",
  "number-of-connected-components-in-an-undirected-graph": "vector<vector<int>> e{{0,1}}; assert(Solution().countComponents(3,e)==2);",
  "graph-valid-tree": "vector<vector<int>> e{{0,1},{1,2},{0,2}}; assert(!Solution().validTree(4,e));",
  "word-ladder": 'vector<string> w{"hot","dog","dot"}; assert(Solution().ladderLength("hit","dog",w)==4);',

  "reconstruct-itinerary": 'vector<vector<string>> e{{"JFK","AAA"},{"JFK","BBB"},{"BBB","JFK"}}; assert(Solution().findItinerary(e)==vector<string>({"JFK","BBB","JFK","AAA"}));',
  "min-cost-to-connect-all-points": "vector<vector<int>> v{{1,0},{2,1},{4,0}}; assert(Solution().minCostConnectPoints(v)==5);",
  "network-delay-time": "vector<vector<int>> e{{1,2,1}}; assert(Solution().networkDelayTime(e,3,1)==-1);",
  "swim-in-rising-water": "vector<vector<int>> v{{0,3},{1,2}}; assert(Solution().swimInWater(v)==2);",
  "alien-dictionary": 'vector<string> w{"abc","ab"}; assert(Solution().alienOrder(w).empty());',
  "cheapest-flights-within-k-stops": "vector<vector<int>> e{{0,1,1},{1,2,1},{0,2,4}}; assert(Solution().findCheapestPrice(3,e,0,2,0)==4);",
  "climbing-stairs": "assert(Solution().climbStairs(5)==8);",
  "min-cost-climbing-stairs": "vector<int> v{10,15,20}; assert(Solution().minCostClimbingStairs(v)==15);",
  "house-robber": "vector<int> v{5,1,1,5}; assert(Solution().rob(v)==10);",
  "house-robber-ii": "vector<int> v{5,1,1,5}; assert(Solution().rob(v)==6);",
  "longest-palindromic-substring": 'assert(Solution().longestPalindrome("cbbd")=="bb");',
  "palindromic-substrings": 'assert(Solution().countSubstrings("aaa")==6);',
  "decode-ways": 'assert(Solution().numDecodings("101") == 1);',
  "coin-change": "vector<int> v{2,4}; assert(Solution().coinChange(v,5)==-1);",
  "maximum-product-subarray": "vector<int> v{-2,3,-4}; assert(Solution().maxProduct(v)==24);",
  "word-break": 'vector<string> w{"foo","bar"}; assert(Solution().wordBreak("foobarfoo",w));',
  "longest-increasing-subsequence": "vector<int> v{1,1,2}; assert(Solution().lengthOfLIS(v)==2);",
  "partition-equal-subset-sum": "vector<int> v{1,2,5}; assert(!Solution().canPartition(v));",
  "unique-paths": "assert(Solution().uniquePaths(3,4)==10);",
  "longest-common-subsequence": 'assert(Solution().longestCommonSubsequence("acb","abc")==2);',
  "best-time-to-buy-and-sell-stock-with-cooldown": "vector<int> v{1,2,3,0,2}; assert(Solution().maxProfit(v)==3);",
  "coin-change-ii": "vector<int> v{1,2,5}; assert(Solution().change(5,v)==4);",
  "target-sum": "vector<int> v{0,0,1}; assert(Solution().findTargetSumWays(v,1)==4);",
  "interleaving-string": 'assert(Solution().isInterleave("ab","cd","acbd"));',
  "longest-increasing-path-in-a-matrix": "vector<vector<int>> v{{1,2},{4,3}}; assert(Solution().longestIncreasingPath(v)==4);",
  "distinct-subsequences": 'assert(Solution().numDistinct("rabbbit","rabbit")==3);',
  "edit-distance": 'assert(Solution().minDistance("horse","ros")==3);',
  "burst-balloons": "vector<int> v{3,1,5,8}; assert(Solution().maxCoins(v)==167);",
  "regular-expression-matching": 'assert(Solution().isMatch("aab","c*a*b"));',

  "maximum-subarray": "vector<int> v{-2,-1,-3}; assert(Solution().maxSubArray(v)==-1);",
  "jump-game": "vector<int> v{2,1,0,3}; assert(!Solution().canJump(v));",
  "jump-game-ii": "vector<int> v{2,3,1,1,4}; assert(Solution().jump(v)==2);",
  "gas-station": "vector<int> g{1,3},c{2,2}; assert(Solution().canCompleteCircuit(g,c)==1);",
  "hand-of-straights": "vector<int> v{1,2,2,3,3,4}; assert(Solution().isNStraightHand(v,3));",
  "merge-triplets-to-form-target-triplet": "vector<vector<int>> v{{3,1,1},{1,2,2}}; vector<int> t{2,2,2}; assert(!Solution().mergeTriplets(v,t));",
  "partition-labels": 'assert(Solution().partitionLabels("abac")==vector<int>({3,1}));',
  "valid-parenthesis-string": 'assert(Solution().checkValidString("(*))") && !Solution().checkValidString("*("));',
  "insert-interval": "vector<vector<int>> v{{1,2},{5,6}}; vector<int> t{2,5}; assert(Solution().insert(v,t)==vector<vector<int>>({{1,6}}));",
  "merge-intervals": "vector<vector<int>> v{{4,5},{1,4}}; assert(Solution().merge(v)==vector<vector<int>>({{1,5}}));",
  "non-overlapping-intervals": "vector<vector<int>> v{{1,2},{1,3},{2,4}}; assert(Solution().eraseOverlapIntervals(v)==1);",
  "meeting-rooms": "vector<vector<int>> v{{1,2},{2,4}}; assert(Solution().canAttendMeetings(v));",
  "meeting-rooms-ii": "vector<vector<int>> v{{1,2},{1,3},{2,4}}; assert(Solution().minMeetingRooms(v)==2);",
  "minimum-interval-to-include-each-query": "vector<vector<int>> v{{1,4},{2,3}}; vector<int> q{2,5,1}; assert(Solution().minInterval(v,q)==vector<int>({2,-1,4}));",
  "rotate-image": "vector<vector<int>> v{{1,2},{3,4}}; Solution().rotate(v); assert(v==vector<vector<int>>({{3,1},{4,2}}));",
  "spiral-matrix": "vector<vector<int>> v{{1,2,3},{4,5,6}}; assert(Solution().spiralOrder(v)==vector<int>({1,2,3,6,5,4}));",
  "set-matrix-zeroes": "vector<vector<int>> v{{1,0},{3,4}}; Solution().setZeroes(v); assert(v==vector<vector<int>>({{0,0},{3,0}}));",
  "happy-number": "assert(Solution().isHappy(19) && !Solution().isHappy(2));",
  "plus-one": "vector<int> v{9,9}; assert(Solution().plusOne(v)==vector<int>({1,0,0}));",
  "powx-n": "assert(Solution().myPow(2,-3)==0.125 && Solution().myPow(1,INT_MIN)==1);",
  "multiply-strings": 'assert(Solution().multiply("99","99")=="9801");',
  "detect-squares": "DetectSquares d; d.add({1,2}); d.add({2,1}); d.add({2,2}); d.add({2,2}); assert(d.count({1,1})==2);",
  "single-number": "vector<int> v{4,-2,4}; assert(Solution().singleNumber(v)==-2);",
  "number-of-1-bits": "assert(Solution().hammingWeight(0x80000001u)==2);",
  "counting-bits": "assert(Solution().countBits(4)==vector<int>({0,1,1,2,1}));",
  "reverse-bits": "assert(Solution().reverseBits(1)==0x80000000u);",
  "missing-number": "vector<int> v{0,2,1}; assert(Solution().missingNumber(v)==3);",
  "sum-of-two-integers": "assert(Solution().getSum(-7,2)==-5);",
  "reverse-integer": "assert(Solution().reverse(1534236469)==0);",
};

const compiler = process.env.CXX || "g++";
test("compile and exercise both C++23 implementations of every roadmap problem", {
  skip: spawnSync(compiler, ["--version"]).status !== 0 && `requires ${compiler}`,
}, t => {
  const dir = mkdtempSync(join(tmpdir(), "recall-cpp-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const program = join(dir, "examples");
  const examples = catalog.flatMap(({ slug }) => {
    const example = cppExample(slug)!;
    return [example, example.neetcode].map(({ code, name }) => ({ slug, code, name }));
  });
  const input = `
    #include <bits/stdc++.h>
    using namespace std;
    struct ListNode {
      int val; ListNode* next = nullptr;
      ListNode() : val(0) {}
      ListNode(int v) : val(v) {}
      ListNode(int v, ListNode* n) : val(v), next(n) {}
    };
    struct TreeNode {
      int val; TreeNode *left=nullptr,*right=nullptr;
      TreeNode() : val(0) {}
      TreeNode(int v) : val(v) {}
      TreeNode(int v, TreeNode* l, TreeNode* r) : val(v), left(l), right(r) {}
    };
    struct Interval { int start, end; Interval() : start(0), end(0) {} Interval(int s, int e) : start(s), end(e) {} };
    ${examples.map(({ slug, name, code }, i) => `
      namespace problem${i} {
        ${slug === "clone-graph" ? "struct Node { int val; vector<Node*> neighbors; Node() : val(0) {} Node(int v) : val(v) {} Node(int v, vector<Node*> n) : val(v), neighbors(n) {} };" : ""}
        ${slug === "copy-list-with-random-pointer" ? "struct Node { int val; Node *next=nullptr,*random=nullptr; Node() : val(0) {} Node(int v) : val(v) {} Node(int v, Node* n, Node* r) : val(v), next(n), random(r) {} };" : ""}
        #line 1 "${slug}: ${name}"
        ${code}
        void check() { ${cases[slug]} }
      }`).join("\n")}
    int main() { ${examples.map((_, i) => `problem${i}::check();`).join("\n")} }
  `;
  execFileSync(compiler, ["-std=c++23", "-pedantic-errors", "-x", "c++", "-", "-o", program], { input });
  execFileSync(program, { timeout: 5000 });
});
