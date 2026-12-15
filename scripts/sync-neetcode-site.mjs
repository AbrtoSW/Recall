#!/usr/bin/env node
/**
 * Fetch the latest C++ from neetcode.io solution pages (not GitHub) and
 * write src/lib/cpp/neetcode-site.json for the app to prefer at load time.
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

function extractCpp(articleBody) {
  const blocks = [...articleBody.matchAll(/```cpp\n([\s\S]*?)```/g)].map((m) => m[1].trim());
  if (!blocks.length) return null;
  // Numbered approaches run brute → optimal; prefer the last C++ block.
  const code = blocks[blocks.length - 1];
  const headings = [...articleBody.matchAll(/^## (\d+)\. (.+)$/gm)].map((m) => ({
    n: Number(m[1]),
    title: m[2].trim(),
  }));
  const approach = headings.length ? headings[headings.length - 1].title : "NeetCode solution";
  let time = null;
  let space = null;
  const lastHeading = headings.at(-1);
  if (lastHeading) {
    const split = articleBody.split(
      new RegExp(`^## ${lastHeading.n}\\. ${escapeReg(lastHeading.title)}$`, "m"),
    );
    const section = (split[1] ?? articleBody).split(/^## \d+\. /m)[0];
    const t = section.match(/-\s*Time complexity:\s*\$?([^$\n]+)\$?/i);
    const s = section.match(/-\s*Space complexity:\s*\$?([^$\n]+)\$?/i);
    if (t) time = tidyComplexity(t[1]);
    if (s) space = tidyComplexity(s[1]);
  }
  return { code, approach, time, space, blockCount: blocks.length };
}

function escapeReg(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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
  const extracted = extractCpp(body);
  if (!extracted) throw new Error(`no cpp blocks for ${slug}`);
  return {
    slug,
    url,
    source: "neetcode.io",
    fetchedAt: new Date().toISOString(),
    name: extracted.approach,
    time: extracted.time,
    space: extracted.space,
    blockCount: extracted.blockCount,
    code: extracted.code,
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
    process.stdout.write(`ok ${slug} (${item.blockCount} cpp)\n`);
  } catch (err) {
    errors.push({ slug, error: String(err.message || err) });
    process.stdout.write(`fail ${slug}: ${err.message || err}\n`);
  }
});

mkdirSync(dirname(outPath), { recursive: true });
const payload = {
  version: 1,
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
