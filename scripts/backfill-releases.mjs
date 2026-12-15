#!/usr/bin/env node
/**
 * Create historical semver tags + GitHub Releases for past feature tips.
 * Idempotent: skips tags/releases that already exist.
 *
 * Usage: node scripts/backfill-releases.mjs [--dry-run] [--remote=github]
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const dryRun = process.argv.includes("--dry-run");
const remote = (process.argv.find(a => a.startsWith("--remote="))?.slice(9)) || "github";

const releases = [
  { tag: "v0.1.0", sha: "bbeb74c4fc9fdc5c894bc1cea723bfc17faa3466", title: "Core tracker", notes: "NeetCode 150 catalog, FSRS reviews, solution versions, and Add problem UX." },
  { tag: "v0.2.0", sha: "030cd96", title: "FSRS + Grok tutor", notes: "Fix FSRS grade collapse; call xAI Grok directly for the tutor." },
  { tag: "v0.3.0", sha: "afb1129", title: "Attempts + input solution", notes: "Same-day attempt updates and Input solution UX." },
  { tag: "v0.4.0", sha: "ac3e495", title: "NeetCode.io sync", notes: "Sync NeetCode C++ from neetcode.io solution pages." },
  { tag: "v0.5.0", sha: "d531c67", title: "Approach patterns", notes: "Show NeetCode approach patterns with a Best pick." },
  { tag: "v0.6.0", sha: "a40704a", title: "Dedupe attempts", notes: "Dedupe legacy same-day attempts on load." },
  { tag: "v0.7.0", sha: "38fddfe", title: "Unified History", notes: "Unify versions and attempts into one History sidebar." },
  { tag: "v0.8.0", sha: "d590672", title: "Interview Best pattern", notes: "Align Interview pick with NeetCode Best patterns in C++23." },
  { tag: "v0.9.0", sha: "60f8eac", title: "Tutor sliding panel", notes: "Show only Ask tutor until the AI review opens." },
  { tag: "v0.10.0", sha: "6415ac8", title: "Roadmap labels + free tutor", notes: "Clarify Roadmap vs Best labels; use free AI Gateway tutor." },
  { tag: "v0.11.0", sha: "779dfdd", title: "Tutor interview score", notes: "Score tutor against interview pick, not mere correctness." },
  { tag: "v0.12.0", sha: "4a65028", title: "Concise tutor layout", notes: "Identify tutor approaches clearly and expand the solution/tutor split." },
  { tag: "v0.13.0", sha: "76317b8", title: "Compact workspace + Why merit", notes: "Compact C++ comparisons, ratings beside My solution, algorithm-merit Why interview pick." },
];

function run(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...opts });
}

function tagExists(tag) {
  try {
    run("git", ["rev-parse", "--verify", `refs/tags/${tag}`]);
    return true;
  } catch {
    return false;
  }
}

function resolveSha(ref) {
  return run("git", ["rev-parse", ref]).trim();
}

function changelogSection(version) {
  const text = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
  const re = new RegExp(`## \\[${version.replace(/\./g, "\\.")}\\][\\s\\S]*?(?=\\n## \\[|\\n\\[|$)`);
  const match = text.match(re);
  return match ? match[0].trim() : "";
}

function githubToken() {
  const out = run("git", ["config", "--global", "--get-regexp", "^url\\.https://x-access-token:.*@github\\.com"]);
  const m = out.match(/x-access-token:([^@\s]+)@github\.com/);
  if (!m) throw new Error("No GitHub x-access-token in git config; RequestAccess AbrtoSW/Recall first.");
  return m[1];
}

function ghApi(method, path, body) {
  const token = githubToken();
  const args = [
    "-sS", "-X", method,
    "-H", `Authorization: Bearer ${token}`,
    "-H", "Accept: application/vnd.github+json",
    "-H", "X-GitHub-Api-Version: 2022-11-28",
    `https://api.github.com${path}`,
  ];
  if (body !== undefined) {
    args.push("-H", "Content-Type: application/json", "-d", JSON.stringify(body));
  }
  const raw = run("curl", args);
  return raw ? JSON.parse(raw) : null;
}

function releaseExists(tag) {
  try {
    const res = ghApi("GET", `/repos/AbrtoSW/Recall/releases/tags/${tag}`);
    return !!res?.id;
  } catch {
    return false;
  }
}

console.log(dryRun ? "Dry run — no tags/releases will be created." : `Backfilling releases to remote ${remote}`);

for (const item of releases) {
  const sha = resolveSha(item.sha);
  const version = item.tag.slice(1);
  const body = [
    `## ${item.title}`,
    "",
    item.notes,
    "",
    changelogSection(version),
  ].filter(Boolean).join("\n");

  if (!tagExists(item.tag)) {
    console.log(`tag ${item.tag} -> ${sha.slice(0, 7)}`);
    if (!dryRun) {
      run("git", ["tag", "-a", item.tag, sha, "-m", `${item.tag}: ${item.title}\n\n${item.notes}`]);
    }
  } else {
    console.log(`tag ${item.tag} already exists`);
  }

  if (dryRun) continue;

  if (releaseExists(item.tag)) {
    console.log(`release ${item.tag} already exists`);
    continue;
  }

  console.log(`release ${item.tag}`);
  const created = ghApi("POST", "/repos/AbrtoSW/Recall/releases", {
    tag_name: item.tag,
    target_commitish: sha,
    name: `${item.tag} — ${item.title}`,
    body,
    draft: false,
    prerelease: false,
    generate_release_notes: false,
  });
  if (!created?.html_url) {
    throw new Error(`Failed to create release ${item.tag}: ${JSON.stringify(created)}`);
  }
  console.log(`  ${created.html_url}`);
}

if (!dryRun) {
  console.log(`Pushing tags to ${remote}…`);
  run("git", ["push", remote, "--tags"]);
}

console.log("Done.");
