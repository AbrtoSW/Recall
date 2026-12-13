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
  return problems.filter(p => tokens.every(t => p.slug.includes(t) || p.title.toLowerCase().includes(t)));
}

export function dueQueue({ problems, today }: Dashboard) {
  return problems.filter(p => p.due && p.due <= today)
    .sort((a,b) => a.due!.localeCompare(b.due!));
}
