import data from "./neetcode.json";
import { dayKey } from "./scheduler";
import type { Dashboard, Problem, Summary } from "./types";

export const catalog = data as Problem[];

/**
 * Daily new-problem target from deliberate-practice and session-length research:
 * focused practice is sustainable around 60–90 minutes, and a first solve plus
 * notes/rating is typically 30–40 minutes. Two new problems fit that window
 * after due reviews. Interview-prep guides land on 2–3 new/day; 2 is the
 * sustainable floor that still leaves room for retrieval.
 */
export const DAILY_NEW = 2;

export function problemSlug(input: string) {
  try {
    const url = new URL(input.trim().replace(/^(www\.)?leetcode\.com\//i, "https://leetcode.com/"));
    if (url.protocol !== "https:" || !["leetcode.com", "www.leetcode.com"].includes(url.host)) return;
    return /^\/problems\/([a-z0-9-]{1,160})(?:\/|$)/i.exec(url.pathname)?.[1].toLowerCase();
  } catch {
    return;
  }
}

const searchAliases: Record<string, string[]> = {
  char: ["char", "chars", "character", "characters"],
  chars: ["char", "chars", "character", "characters"],
  character: ["char", "chars", "character", "characters"],
  characters: ["char", "chars", "character", "characters"],
};

function searchTokens(query: string) {
  return query.toLowerCase().trim().split(/[\s-]+/).filter(Boolean);
}

function tokenForms(token: string) {
  return searchAliases[token] ?? [token];
}

function matchesToken(problem: Problem, token: string) {
  const title = problem.title.toLowerCase();
  return tokenForms(token).some(form => problem.slug.includes(form) || title.includes(form));
}

function searchRank(problem: Problem, query: string, tokens: string[]) {
  const title = problem.title.toLowerCase();
  const phrase = tokens.join(" ");
  const slugPhrase = tokens.join("-");
  let score = 0;
  if (problem.slug === slugPhrase) score += 1000;
  if (title === query || title === phrase) score += 800;
  if (title.startsWith(phrase) || problem.slug.startsWith(slugPhrase)) score += 400;
  if (title.includes(phrase) || problem.slug.includes(slugPhrase)) score += 200;
  const titleTokens = title.split(/[\s-]+/);
  if (tokens.every((token, index) => tokenForms(token).some(form => titleTokens[index]?.startsWith(form)))) {
    score += 80;
  }
  score += tokens.filter(token => titleTokens.some(word => tokenForms(token).some(form => word.startsWith(form)))).length;
  return score;
}

export function search(query: string, problems: Problem[]) {
  const slug = problemSlug(query);
  if (slug) return problems.filter(p => p.slug === slug);
  const normalized = query.toLowerCase().trim();
  const tokens = searchTokens(query);
  if (!tokens.length) return problems.slice();
  return problems.filter(p => tokens.every(token => matchesToken(p, token)))
    .sort((a, b) => searchRank(b, normalized, tokens) - searchRank(a, normalized, tokens));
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
 * Caps at DAILY_NEW by default so a day stays inside a focused-practice window.
 */
export function exploreQueue({ problems }: Pick<Dashboard, "problems">, limit = DAILY_NEW): Problem[] {
  const cap = Math.min(Math.max(limit, 0), DAILY_NEW);
  if (cap === 0) return [];
  const tracked = new Map(problems.map(p => [p.slug, p] as const));
  const tried = (slug: string) => {
    const row = tracked.get(slug);
    return !!row && (row.attempts > 0 || row.versions > 0 || !!row.firstSavedAt);
  };
  const untried = catalog.filter(p => !tried(p.slug));
  if (!untried.length) return [];

  const topicsWithWork = new Set(untried.map(p => p.topic));
  let activeTopic: string | undefined;
  let latest = "";
  for (const row of problems) {
    const stamp = row.lastAttempt ?? row.firstSavedAt;
    if (!stamp || !topicsWithWork.has(row.topic)) continue;
    if (stamp > latest) {
      latest = stamp;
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

function onDay(stamp: string | null, today: string) {
  return !!stamp && dayKey(new Date(stamp)) === today;
}

function ratedOn(problem: Summary, today: string) {
  return onDay(problem.lastAttempt, today);
}

function startedToday(problem: Summary, today: string) {
  if (onDay(problem.firstSavedAt, today)) return true;
  return ratedOn(problem, today) && problem.attempts === 1 && !problem.firstSavedAt;
}

/** Today's quota: 2 new solves, plus every FSRS review that is due or overdue. */
export function dailyPlan(data: Dashboard) {
  const newCompleted = data.problems.filter(problem => startedToday(problem, data.today));
  const reviewsCompleted = data.problems.filter(problem =>
    ratedOn(problem, data.today) && problem.attempts > 1);
  const reviewsPending = dueQueue(data);
  const newDone = newCompleted.length;
  const reviewsDone = reviewsCompleted.length;
  const newRemaining = Math.max(0, DAILY_NEW - newDone);
  const dayTopic = newCompleted[0]?.topic;
  const topicLeft = dayTopic
    ? catalog.filter(problem => problem.topic === dayTopic && !data.problems.some(row =>
      row.slug === problem.slug && (row.attempts > 0 || row.versions > 0 || !!row.firstSavedAt)))
    : [];
  const explore = !newRemaining ? []
    : topicLeft.length ? topicLeft.slice(0, newRemaining)
    : exploreQueue(data, newRemaining);
  const reviewTarget = reviewsDone + reviewsPending.length;
  return {
    newTarget: DAILY_NEW,
    newDone: Math.min(newDone, DAILY_NEW),
    newRemaining,
    reviewTarget,
    reviewsDone,
    reviewsDue: reviewsPending.length,
    newCompleted,
    reviewsCompleted,
    reviewsPending,
    explore,
    complete: newDone >= DAILY_NEW && reviewsPending.length === 0,
  };
}
