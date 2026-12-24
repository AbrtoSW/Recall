import data from "./neetcode.json";
import { dayKey } from "./scheduler";
import type { Dashboard, Problem, Summary } from "./types";

export const catalog = data as Problem[];

export const DAILY_NEW = 1;

const coreTopics = new Set([
  "Arrays & Hashing", "Two Pointers", "Sliding Window", "Binary Search", "Stack",
  "Trees", "Graphs", "Heap / Priority Queue", "Intervals", "1-D Dynamic Programming",
]);
const classicHards = new Set([
  "trapping-rain-water", "minimum-window-substring", "sliding-window-maximum",
  "largest-rectangle-in-histogram", "binary-tree-maximum-path-sum",
  "serialize-and-deserialize-binary-tree", "find-median-from-data-stream", "word-ladder",
]);

function sprintTier(p: Problem) {
  if (coreTopics.has(p.topic) && p.difficulty === "Medium") return 0;
  return classicHards.has(p.slug) ? 1 : 2;
}

const sprintOrder = [...catalog].sort((a, b) => sprintTier(a) - sprintTier(b));
const sprintMediums = catalog.filter(p => sprintTier(p) === 0);
const sprintTopics = [...new Set(sprintMediums.map(p => p.topic))];

// Follow new study, not the last due review or a bulk import. Even an Easy
// like Valid Parentheses identifies the topic whose Mediums should come next.
function latestStudy(problems: Summary[], topics?: string[]) {
  let latest = "";
  let index = -1;
  for (const p of problems) {
    if (p.imported || p.status !== "active") continue;
    const first = p.firstAttempt ?? (p.attempts === 1 ? p.lastAttempt : null);
    const stamp = first && p.firstSavedAt ? (first < p.firstSavedAt ? first : p.firstSavedAt) : first ?? p.firstSavedAt;
    if (!stamp || stamp < latest) continue;
    const i = catalog.findIndex(item => item.slug === p.slug);
    if (i < 0 || (topics && !topics.includes(catalog[i].topic))) continue;
    if (stamp > latest || i > index) {
      latest = stamp;
      index = i;
    }
  }
  return index;
}

function nextSprintMedium(problems: Summary[], skip: Set<string>) {
  const solved = new Set(problems.filter(p => p.solved).map(p => p.slug));
  const groups = sprintTopics.map(topic => sprintMediums.filter(p => p.topic === topic));
  const complete = groups.map(group => group.every(p => solved.has(p.slug)));
  let start = 0;
  for (let i = 1; i < groups.length; i++) {
    if (complete[i - 1] && complete[i]) start = i + 1;
  }
  const latest = latestStudy(problems, sprintTopics);
  if (latest >= 0) start = Math.max(start, sprintTopics.indexOf(catalog[latest].topic));
  for (const group of [...groups.slice(start), ...groups.slice(0, start)]) {
    const next = group.find(p => !skip.has(p.slug));
    if (next) return next;
  }
}

export function problemSlug(input: string) {
  try {
    const url = new URL(input.trim().replace(/^(www\.)?leetcode\.com\//i, "https://leetcode.com/"));
    if (url.protocol !== "https:" || !["leetcode.com", "www.leetcode.com"].includes(url.host)) return;
    return /^\/problems\/([a-z0-9-]{1,160})(?:\/|$)/i.exec(url.pathname)?.[1].toLowerCase();
  } catch {
    return;
  }
}

export function matchKnown(text: string) {
  const matched = new Set<string>();
  let unmatched = 0;
  for (const line of text.split(/\r?\n/)) {
    const title = line.trim().replace(/^\d+\.\s+/, "").toLowerCase();
    if (!title) continue;
    const slug = problemSlug(title) ?? title;
    const problem = catalog.find(p => p.slug === slug || p.title.toLowerCase() === title);
    if (problem) matched.add(problem.slug);
    else unmatched++;
  }
  return { matched: [...matched], unmatched };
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
  return problems.filter(p => p.status === "active" && p.due && p.due <= today)
    .sort((a,b) => b.lapses - a.lapses || a.due!.localeCompare(b.due!));
}

export function exploreQueue({ problems, settings }: Pick<Dashboard, "problems" | "settings">): Problem[] {
  const skip = new Set(problems.filter(p => p.status !== "active" || p.solved || p.attempts || p.versions).map(p => p.slug));
  if (settings.curriculum === "sprint") {
    const next = nextSprintMedium(problems, skip);
    if (next) return [next];
  }
  const start = settings.curriculum === "standard" ? latestStudy(problems) + 1 : 0;
  const ordered = start ? [...catalog.slice(start), ...catalog.slice(0, start)]
    : settings.curriculum === "sprint" ? sprintOrder : catalog;
  return ordered.filter(p => !skip.has(p.slug)).slice(0, DAILY_NEW);
}

function onDay(stamp: string | null, today: string) {
  return !!stamp && dayKey(new Date(stamp)) === today;
}

function ratedOn(problem: Summary, today: string) {
  return onDay(problem.lastAttempt, today);
}

function startedToday(problem: Summary, today: string) {
  if (problem.imported) return false;
  if (problem.attempts > 1 || (problem.lastAttempt && !ratedOn(problem, today))) return false;
  if (onDay(problem.firstSavedAt, today)) return true;
  return ratedOn(problem, today) && problem.attempts === 1 && !problem.firstSavedAt;
}

export function dailyPlan(data: Dashboard) {
  const newCompleted = data.problems.filter(problem => startedToday(problem, data.today));
  const reviewsCompleted = data.problems.filter(problem =>
    ratedOn(problem, data.today) && (problem.imported || problem.attempts > 1));
  const reviewsPending = dueQueue(data);
  const newDone = newCompleted.length;
  const reviewsDone = reviewsCompleted.length;
  const candidates = data.reviewOnly || newDone ? [] : exploreQueue(data);
  const newTarget = data.reviewOnly ? 0 : newDone ? DAILY_NEW : candidates.length;
  const newRemaining = candidates.length;
  const reviewTarget = reviewsDone + reviewsPending.length;
  return {
    newTarget,
    newDone: Math.min(newDone, DAILY_NEW),
    newRemaining,
    reviewTarget,
    reviewsDone,
    reviewsDue: reviewsPending.length,
    newCompleted,
    reviewsCompleted,
    reviewsPending,
    explore: candidates,
    suggestReviewOnly: reviewsPending.length >= data.settings.reviewOnlyThreshold,
    complete: !newRemaining && reviewsPending.length === 0,
  };
}
