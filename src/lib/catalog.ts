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

/** Untried catalog problems, preferring open topics the learner has already started. */
export function exploreQueue({ problems }: Pick<Dashboard, "problems">, limit = 5): Problem[] {
  const tracked = new Map(problems.map(p => [p.slug, p] as const));
  const tried = (slug: string) => (tracked.get(slug)?.attempts ?? 0) > 0;
  const picks: Problem[] = [];
  const seen = new Set<string>();

  const topics = Array.from(new Set(catalog.map(p => p.topic)));
  for (const topic of topics) {
    const inTopic = catalog.filter(p => p.topic === topic);
    const started = inTopic.some(p => tried(p.slug) || tracked.get(p.slug)?.solved);
    if (!started) continue;
    const next = inTopic.find(p => !tried(p.slug));
    if (next && !seen.has(next.slug)) {
      picks.push(next);
      seen.add(next.slug);
      if (picks.length >= limit) return picks;
    }
  }

  for (const problem of catalog) {
    if (tried(problem.slug) || seen.has(problem.slug)) continue;
    picks.push(problem);
    seen.add(problem.slug);
    if (picks.length >= limit) break;
  }
  return picks;
}
