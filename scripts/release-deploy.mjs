#!/usr/bin/env node
/**
 * Cut a GitHub Release then deploy to Vercel production.
 *
 * Usage:
 *   npm run release:deploy          # bump minor
 *   npm run release:deploy -- --patch
 *   npm run release:deploy -- --dry-run
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dryRun = process.argv.includes("--dry-run");
const patch = process.argv.includes("--patch");
const remote = process.env.GITHUB_REMOTE || "github";

function run(cmd, args, opts = {}) {
  console.log(`$ ${cmd} ${args.join(" ")}`);
  if (dryRun && opts.skipDry) return "";
  return execFileSync(cmd, args, { encoding: "utf8", cwd: root, stdio: opts.stdio ?? "inherit", ...opts });
}

function runOut(cmd, args) {
  return execFileSync(cmd, args, { encoding: "utf8", cwd: root }).trim();
}

function githubToken() {
  const out = runOut("git", ["config", "--global", "--get-regexp", "^url\\.https://x-access-token:.*@github\\.com"]);
  const m = out.match(/x-access-token:([^@\s]+)@github\.com/);
  if (!m) throw new Error("No GitHub x-access-token; RequestAccess AbrtoSW/Recall first.");
  return m[1];
}

function bump(version, kind) {
  const [maj, min, pat] = version.split(".").map(Number);
  if (kind === "patch") return `${maj}.${min}.${pat + 1}`;
  return `${maj}.${min + 1}.0`;
}

function todayNY() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function commitsSince(tag) {
  try {
    return runOut("git", ["log", `${tag}..HEAD`, "--pretty=format:- %s"]).trim();
  } catch {
    return runOut("git", ["log", "-10", "--pretty=format:- %s"]).trim();
  }
}

const pkgPath = join(root, "package.json");
const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
const next = bump(pkg.version, patch ? "patch" : "minor");
const tag = `v${next}`;
const lastTag = (() => {
  try {
    return runOut("git", ["describe", "--tags", "--abbrev=0"]);
  } catch {
    return null;
  }
})();

const bullets = commitsSince(lastTag || "HEAD~5") || "- Release packaging and deploy.";
const section = `## [${next}] - ${todayNY()}

### Changed

${bullets}

`;

console.log(`Releasing ${pkg.version} → ${next}${dryRun ? " (dry-run)" : ""}`);

if (!dryRun) {
  pkg.version = next;
  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);

  const changelogPath = join(root, "CHANGELOG.md");
  const changelog = readFileSync(changelogPath, "utf8");
  const marker = "and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).\n\n";
  if (!changelog.includes(marker)) throw new Error("CHANGELOG.md missing semver marker");
  let nextLog = changelog.replace(marker, `${marker}${section}`);
  const link = `[${next}]: https://github.com/AbrtoSW/Recall/releases/tag/${tag}`;
  if (!nextLog.includes(link)) {
    nextLog = `${nextLog.trimEnd()}\n${link}\n`;
  }
  writeFileSync(changelogPath, nextLog);

  run("git", ["add", "package.json", "CHANGELOG.md"]);
  run("git", ["commit", "-m", `chore(release): ${tag}`]);
  run("git", ["tag", "-a", tag, "-m", `${tag}\n\n${bullets}`]);
  run("git", ["push", remote, "HEAD:main"]);
  run("git", ["push", remote, tag]);
  // Keep Origin in sync when present
  try {
    run("git", ["push", "origin", "HEAD:main"]);
    run("git", ["push", "origin", tag]);
  } catch {
    console.warn("Origin push skipped (not configured or rejected).");
  }

  const token = githubToken();
  const body = section.trim();
  const payload = JSON.stringify({
    tag_name: tag,
    name: tag,
    body,
    draft: false,
    prerelease: false,
  });
  const raw = execFileSync("curl", [
    "-sS", "-X", "POST",
    "-H", `Authorization: Bearer ${token}`,
    "-H", "Accept: application/vnd.github+json",
    "-H", "Content-Type: application/json",
    "https://api.github.com/repos/AbrtoSW/Recall/releases",
    "-d", payload,
  ], { encoding: "utf8", cwd: root });
  const created = JSON.parse(raw);
  if (!created.html_url) throw new Error(`Release failed: ${raw}`);
  console.log(`GitHub Release: ${created.html_url}`);
}

run("npx", ["vercel", "deploy", "--prod", "--yes"], dryRun ? { skipDry: true } : {});
console.log(dryRun ? "Dry run complete." : `Deployed ${tag}.`);
