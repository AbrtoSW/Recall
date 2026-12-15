import data from "./neetcode.json";
import type { Dashboard, Problem } from "./types";

export const catalog = data as Problem[];

export function problemSlug(input: string) {
  try {
    const url = new URL(input.trim().replace(/^(www\.)?leetcode\.com\//i, "https://leetcode.com/"));
    if (url.protocol !== "https:" || !["leetcode.com", "www.leetcode.com"].includes(url.host)) return;
    return /^\/problems\/([a-z0-9-]{1,160})(?:\/|$)/i.exec(url.pathname)?.[1].toLowerCase();
  } catch {
    return;
  }
}

export function search(query: string, problems: Problem[]) {
  const slug = problemSlug(query);
  if (slug) return problems.filter(p => p.slug === slug);
  const tokens = query.toLowerCase().trim().split(/[\s-]+/);
  const exact = (p: Problem) => Number(p.slug === tokens.join("-"));
  return problems.filter(p => tokens.every(t => p.slug.includes(t) || p.title.toLowerCase().includes(t)))
    .sort((a,b) => exact(b) - exact(a));
}

export function titleFromSlug(slug: string) {
  return slug.split("-").map(word => /^(ii|iii|iv|vi|vii|viii|ix|lru|lfu|bst|sql)$/.test(word)
    ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

export function dueQueue({ problems, today }: Dashboard) {
  return problems.filter(p => p.due && p.due <= today)
    .sort((a,b) => a.due!.localeCompare(b.due!));
}

/**
 * Up to `limit` untried NeetCode problems from the single topic you're actively
 * studying (latest lastAttempt among topics that still have untried work).
 * Caps at 3 by default to avoid burnout.
 */
export function exploreQueue({ problems }: Pick<Dashboard, "problems">, limit = 3): Problem[] {
  const cap = Math.min(Math.max(limit, 1), 3);
  const tracked = new Map(problems.map(p => [p.slug, p] as const));
  const tried = (slug: string) => (tracked.get(slug)?.attempts ?? 0) > 0;
  const untried = catalog.filter(p => !tried(p.slug));
  if (!untried.length) return [];

  const topicsWithWork = new Set(untried.map(p => p.topic));
  let activeTopic: string | undefined;
  let latest = "";
  for (const row of problems) {
    if (!row.lastAttempt || !topicsWithWork.has(row.topic)) continue;
    if (row.lastAttempt > latest) {
      latest = row.lastAttempt;
      activeTopic = row.topic;
    }
  }
  if (!activeTopic) activeTopic = untried[0].topic;

  return untried.filter(p => p.topic === activeTopic).slice(0, cap);
}

/** Topic currently driving New-to-explore (for Today copy). */
export function exploreTopic({ problems }: Pick<Dashboard, "problems">): string | null {
  return exploreQueue({ problems }, 1)[0]?.topic ?? null;
}
