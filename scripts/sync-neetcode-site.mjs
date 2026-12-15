#!/usr/bin/env node
/**
 * Fetch C++ approaches from neetcode.io solution pages (not GitHub) and
 * write src/lib/cpp/neetcode-site.json for the app to prefer at load time.
 *
 * Each slug includes every numbered approach with a pattern label; the last
 * approach is marked best and also flattened onto code/name/time/space.
 *
 * Usage: node scripts/sync-neetcode-site.mjs [--limit N] [--slug two-sum]
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const catalog = JSON.parse(readFileSync(join(root, "src/lib/neetcode.json"), "utf8"));
const outPath = join(root, "src/lib/cpp/neetcode-site.json");

const args = process.argv.slice(2);
const limitIdx = args.indexOf("--limit");
const slugIdx = args.indexOf("--slug");
const limit = limitIdx >= 0 ? Number(args[limitIdx + 1]) : Infinity;
const only = slugIdx >= 0 ? new Set(args[slugIdx + 1].split(",")) : null;

const concurrency = 6;
const base = "https://neetcode.io/solutions";

const patternRules = [
  [/brute\s*force/i, "Brute Force"],
  [/sliding\s*window/i, "Sliding Window"],
  [/fast\s*(and|&)\s*slow|floyd.?s?\s*cycle/i, "Two Pointers"],
  [/two\s*pointers?/i, "Two Pointers"],
  [/binary\s*search|segment\s*tree/i, "Binary Search"],
  [/hash\s*map|hashmap|hash\s*table/i, "Hash Map"],
  [/hash\s*set|hashset/i, "Hash Set"],
  [/union\s*find|disjoint/i, "Union Find"],
  [/dynamic\s*programming|\bdp\b|memoization|tabulation/i, "Dynamic Programming"],
  [/backtrack/i, "Backtracking"],
  [/bit\s*manip|built-?in\s*function/i, "Bit Manipulation"],
  [/linked\s*list/i, "Linked List"],
  [/tree\s*dfs|dfs\s*\(.*tree|inorder|preorder|postorder|morris/i, "Tree DFS"],
  [/tree\s*bfs|bfs\s*\(.*tree|level\s*order/i, "Tree BFS"],
  [/\btrie\b|prefix\s*tree/i, "Trie"],
  [/\bheap\b|priority\s*queue/i, "Heap"],
  [/\bstack\b|monotonic\s*stack/i, "Stack"],
  [/\bqueue\b|deque|monotonic\s*queue/i, "Queue"],
  [/graph|dijkstra|topolog|bellman|kruskal|prim/i, "Graph"],
  [/greedy/i, "Greedy"],
  [/interval/i, "Interval"],
  [/sort/i, "Sorting"],
  [/math|geometry|counting|combinator|multiplicat|transpose|matrix|kadane/i, "Math"],
  [/design|data\s*structure|cache|stream/i, "Design"],
  [/recursion|recursive/i, "Recursion"],
  [/iteration|iterative/i, "Iteration"],
  [/divide\s*and\s*conquer/i, "Divide and Conquer"],
];

function patternFromTitle(title) {
  for (const [re, label] of patternRules) {
    if (re.test(title)) return label;
  }
  return "Other";
}

function sectionComplexity(section) {
  const t = section.match(/-\s*Time complexity:\s*\$?([^$\n]+)\$?/i);
  const s = section.match(/-\s*Space complexity:\s*\$?([^$\n]+)\$?/i);
  return {
    time: t ? tidyComplexity(t[1]) : null,
    space: s ? tidyComplexity(s[1]) : null,
  };
}

function extractApproaches(articleBody) {
  const headings = [...articleBody.matchAll(/^## (\d+)\. (.+)$/gm)].map((m) => ({
    index: m.index,
    n: Number(m[1]),
    title: m[2].trim(),
  }));
  if (!headings.length) {
    const blocks = [...articleBody.matchAll(/```cpp\n([\s\S]*?)```/g)].map((m) => m[1].trim());
    if (!blocks.length) return null;
    const { time, space } = sectionComplexity(articleBody);
    return [{
      name: "NeetCode solution",
      pattern: "Other",
      time,
      space,
      code: blocks[blocks.length - 1],
      best: true,
    }];
  }

  const approaches = [];
  for (let i = 0; i < headings.length; i++) {
    const start = headings[i].index;
    const end = i + 1 < headings.length ? headings[i + 1].index : articleBody.length;
    const section = articleBody.slice(start, end);
    const blocks = [...section.matchAll(/```cpp\n([\s\S]*?)```/g)].map((m) => m[1].trim());
    if (!blocks.length) continue;
    const { time, space } = sectionComplexity(section);
    approaches.push({
      name: headings[i].title,
      pattern: patternFromTitle(headings[i].title),
      time,
      space,
      code: blocks[blocks.length - 1],
      best: false,
    });
  }
  if (!approaches.length) return null;
  approaches[approaches.length - 1].best = true;
  return approaches;
}

function tidyComplexity(value) {
  return value
    .replace(/\\log/g, "log")
    .replace(/\\times/g, "*")
    .replace(/\\cdot/g, "*")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchSolution(slug) {
  const url = `${base}/${slug}`;
  const res = await fetch(url, {
    headers: {
      "user-agent": "RecallNeetCodeSync/1.0 (local sync; +https://neetcode.io)",
      accept: "text/html",
    },
  });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const html = await res.text();
  const match = html.match(/<script[^>]*id="ng-state"[^>]*>([\s\S]*?)<\/script>/i);
  if (!match) throw new Error(`missing ng-state for ${slug}`);
  const state = JSON.parse(match[1]);
  const key = Object.keys(state).find((k) => k.startsWith("solution-") && !k.includes("headings"));
  const body = key && state[key]?.articleBody;
  if (!body) throw new Error(`missing articleBody for ${slug}`);
  const approaches = extractApproaches(body);
  if (!approaches) throw new Error(`no cpp approaches for ${slug}`);
  const best = approaches.find((item) => item.best) ?? approaches[approaches.length - 1];
  return {
    slug,
    url,
    source: "neetcode.io",
    fetchedAt: new Date().toISOString(),
    name: best.name,
    pattern: best.pattern,
    time: best.time,
    space: best.space,
    blockCount: approaches.length,
    code: best.code,
    approaches,
  };
}

async function mapPool(items, size, fn) {
  const out = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, () => worker()));
  return out;
}

const targets = catalog
  .map((p) => p.slug)
  .filter((slug) => !only || only.has(slug))
  .slice(0, Number.isFinite(limit) ? limit : undefined);

console.log(`Fetching ${targets.length} solution page(s) from neetcode.io…`);

const results = {};
const errors = [];
await mapPool(targets, concurrency, async (slug) => {
  try {
    const item = await fetchSolution(slug);
    results[slug] = item;
    process.stdout.write(`ok ${slug} (${item.approaches.length} approaches, best=${item.pattern})\n`);
  } catch (err) {
    errors.push({ slug, error: String(err.message || err) });
    process.stdout.write(`fail ${slug}: ${err.message || err}\n`);
  }
});

mkdirSync(dirname(outPath), { recursive: true });
const payload = {
  version: 2,
  source: "https://neetcode.io/solutions/{slug}",
  generatedAt: new Date().toISOString(),
  count: Object.keys(results).length,
  solutions: results,
  errors,
};
writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n");
console.log(`Wrote ${payload.count} solutions → ${outPath}`);
if (errors.length) {
  console.error(`${errors.length} failed:`, errors.map((e) => e.slug).join(", "));
  process.exitCode = 1;
}
