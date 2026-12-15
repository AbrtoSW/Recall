import { generateText, Output } from "ai";
import { z } from "zod";
import { prettyComplexity } from "@/lib/complexity";
import type { CppExample } from "@/lib/cpp";

/** $0 AI Gateway language model with structured-output support. */
export const TUTOR_MODEL = "nvidia/nemotron-3.5-lightning-free";
const CODE_LIMIT = 6000;
const NOTES_LIMIT = 4000;

export const tutorRequest = z.object({
  code: z.string().max(100_000),
  language: z.string().max(64).default("C++"),
  notes: z.string().max(20_000).default(""),
}).refine(v => v.code.trim() || v.notes.trim(), {
  message: "Add code or notes before asking the tutor.",
});

export const tutorReview = z.object({
  score: z.number().int().min(1).max(10),
  verdict: z.enum(["solid", "minor_gaps", "needs_work"]),
  /** Correctness / clarity of what they wrote, independent of interview-pick match. */
  solutionQuality: z.enum(["good", "okay", "weak"]),
  /** True when they should rehearse the interview pick next. */
  focusInterview: z.boolean(),
  /** One short sentence. No filler. */
  summary: z.string().max(160),
  /** What the learner actually used. */
  used: z.object({
    approach: z.string().max(80),
    pattern: z.string().max(64),
    time: z.string().max(40),
    space: z.string().max(40),
  }),
  strengths: z.array(z.string().max(120)).max(3),
  improvements: z.array(z.string().max(140)).max(3),
  notesFeedback: z.string().max(160).nullable(),
  comparedTo: z.object({
    interview: z.string().max(160),
    neetcode: z.string().max(160).nullable(),
  }),
});

export type TutorReview = z.infer<typeof tutorReview>;

const cooldown = new Map<string, number>();
const COOLDOWN_MS = 8_000;

export function tutorCooldown(key: string) {
  const until = cooldown.get(key) ?? 0;
  const wait = until - Date.now();
  if (wait > 0) return Math.ceil(wait / 1000);
  cooldown.set(key, Date.now() + COOLDOWN_MS);
  return 0;
}

function clip(text: string, limit: number) {
  const trimmed = text.trim();
  if (trimmed.length <= limit) return trimmed;
  return `${trimmed.slice(0, limit)}\n…[truncated for cost]`;
}

function referenceBlock(example?: CppExample) {
  if (!example) {
    return "No bundled interview/NeetCode references for this problem. Judge only correctness ideas, clarity, and the learner's notes. Do not invent a reference solution.";
  }
  return [
    "Interview pick:",
    `Name: ${example.name}`,
    `Approach: ${example.approach}`,
    `Time: ${example.time}; Space: ${example.space}`,
    "```cpp",
    clip(example.code, CODE_LIMIT),
    "```",
    "",
    "NeetCode 150 adaptation:",
    `File: ${example.neetcode.file}`,
    `Name: ${example.neetcode.name}`,
    `Comparison note: ${example.neetcode.comparison}`,
    `Time: ${example.neetcode.time}; Space: ${example.neetcode.space}`,
    "```cpp",
    clip(example.neetcode.code, CODE_LIMIT),
    "```",
  ].join("\n");
}

export function buildTutorPrompt(input: {
  title: string;
  slug: string;
  difficulty: string;
  topic?: string | null;
  language: string;
  code: string;
  notes: string;
  example?: CppExample;
}) {
  return [
    `Problem: ${input.title} (${input.slug})`,
    `Difficulty: ${input.difficulty}${input.topic ? `; Topic: ${input.topic}` : ""}`,
    "",
    "Learner solution:",
    `Language: ${input.language || "unspecified"}`,
    "```",
    clip(input.code, CODE_LIMIT) || "(no code provided)",
    "```",
    "",
    "Learner notes:",
    clip(input.notes, NOTES_LIMIT) || "(no notes)",
    "",
    "Reference solutions already in the tracker (authoritative for comparison):",
    referenceBlock(input.example),
  ].join("\n");
}

const instructions = `You are a terse interview tutor for a personal LeetCode tracker.
Review the learner's code and notes. Never write replacement code or rewrites.
Compare against the interview pick first, then NeetCode Best in the prompt.
If references are missing, stay conservative — do not invent an "optimal" solution.

Output contract (strict):
- used.approach: short name for what THEY wrote (e.g. "Buy/sell two pointers", "One-pass min-buy DP", "Nested brute force"). NEVER "Custom", "unclear", "unknown", or "Other".
- used.pattern: pattern family THEY used (e.g. "Two Pointers", "Dynamic Programming", "Hash Map", "Brute Force"). NEVER "Other" or "Unknown".
- used.time / used.space: Big-O of THEIR solution as compact strings like "O(n)" or "O(n) average". Infer from loops/structures; prefer a best-effort guess over "unclear".
- summary: ONE sentence, ≤22 words. State match vs interview pick. No fluff.
- strengths / improvements: ≤3 bullets each. Fragments OK. No restating the score.
- notesFeedback: one short coaching line, or null if notes absent/already good.
- comparedTo.interview / comparedTo.neetcode: short labels, not essays (e.g. "Interview: One-pass min-buy DP · O(n)/O(1)").

Scoring rules:
- solutionQuality: "good" if the attempt looks correct/clear; "okay" if partial or messy; "weak" if wrong/unclear. Independent of interview-pick match.
- focusInterview: true when they should rehearse the interview pick next (mismatch or weak recall); false when they already match it.
- Match interview pick (same approach family + complexity) → verdict "solid", score 9, improvements [], focusInterview false, solutionQuality usually "good". Renamed variables / wording / int types that keep the same algorithm still match.
- Do NOT dock to 8 for missing Big-O in notes, style nits, or non-exact wording when the approach family matches — optional notesFeedback only.
- Correct but different approach than interview pick → "minor_gaps", score 6–8, solutionQuality "good", focusInterview true. One improvement: rehearse the interview pick by name.
- Matching NeetCode Best while missing the interview pick still counts as different unless Best and interview share the same pattern.
- No micro-optimizations or style nits when the only gap is approach mismatch.
- score is interview-recall readiness for the interview pick, not raw LeetCode correctness alone.
- No motivational filler. No hallucinated acceptance claims.`;

const BOILERPLATE = new Set([
  "class", "solution", "public", "private", "protected", "return", "vector", "string",
  "bool", "boolean", "int", "long", "void", "auto", "const", "nullptr", "true", "false",
  "for", "while", "if", "else", "switch", "case", "break", "continue", "size", "empty",
  "push", "pop", "back", "front", "begin", "end", "std", "using", "include", "iostream",
]);

function normalizeCode(code: string) {
  return code.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\b(ssize|nums\.size\(\)|n)\b/g, "n")
    .replace(/\b(unordered_map|hash_map|hashmap)\b/gi, "map")
    .replace(/\b(unordered_set|hash_set|hashset)\b/gi, "set")
    .replace(/\b(complement|needed|diff|target\s*-\s*\w+)\b/gi, "complement")
    .replace(/\b(seen|index|mp)\b/gi, "store")
    .replace(/\b(min_buy|minbuy|cheapest|minprice|buyprice)\b/gi, "minbuy")
    .replace(/\b(maxp|maxprofit|best|profit)\b/gi, "profit")
    .replace(/\s+/g, " ").trim().toLowerCase();
}

function tokens(code: string) {
  return new Set(
    code.split(/[^a-z0-9_]+/).filter(token => token.length > 1 && !BOILERPLATE.has(token)),
  );
}

function similarity(a: string, b: string) {
  if (!a || !b) return 0;
  const left = tokens(a);
  const right = tokens(b);
  if (!left.size || !right.size) return 0;
  let overlap = 0;
  for (const token of left) if (right.has(token)) overlap += 1;
  return overlap / Math.max(left.size, right.size);
}

function hasMapLookup(code: string) {
  return (/\bmap\b/.test(code) || /\bdict\b/.test(code) || /\{}/.test(code))
    && /\bcomplement\b/.test(code);
}

function hasSetScan(code: string) {
  return /\bset\b/.test(code) && (/\binsert\b/.test(code) || /\bin\b/.test(code));
}

function hasRunningMinBuy(code: string) {
  return /\bminbuy\b/.test(code) && /\bprofit\b/.test(code);
}

function hasBuySellPointers(code: string) {
  return /\b(while|for)\b/.test(code)
    && (/\bl\b/.test(code) || /\bleft\b/.test(code))
    && (/\br\b/.test(code) || /\bright\b/.test(code));
}

/** Two-pointer rain-water / container style: L/R indices + running max + accumulated water. */
function hasTwoPointerRunningMax(code: string) {
  const hasEnds = (/\bl\b/.test(code) || /\bleft\b/.test(code) || /\bi\b/.test(code))
    && (/\br\b/.test(code) || /\bright\b/.test(code) || /\bj\b/.test(code));
  const hasMax = /\b(leftmax|rightmax|maxleft|maxright|maxl|maxr)\b/.test(code)
    || (/\bmax\s*\(/.test(code) && /\bmax\b/.test(code));
  const hasWater = /\b(water|result|ans|trapped|area)\b/.test(code);
  return /\bwhile\b/.test(code) && hasEnds && hasMax && hasWater;
}

function sameApproach(learner: string, reference: string) {
  if (!learner || !reference) return false;
  if (hasMapLookup(learner) && hasMapLookup(reference)) return true;
  if (hasSetScan(learner) && hasSetScan(reference)) return true;
  if (hasRunningMinBuy(learner) && hasRunningMinBuy(reference)) return true;
  if (hasBuySellPointers(learner) && hasBuySellPointers(reference)
    && !hasTwoPointerRunningMax(learner) && !hasTwoPointerRunningMax(reference)) {
    return true;
  }
  if (hasTwoPointerRunningMax(learner) && hasTwoPointerRunningMax(reference)) return true;
  const markers = [
    ["queue", "bfs"],
    ["stack"],
    ["priority_queue", "heap"],
  ];
  return markers.some(group =>
    group.every(token => learner.includes(token) && reference.includes(token)),
  );
}

function complexityFromNotes(notes: string) {
  const timeHit = notes.match(/\bO\([^)]+\)\s*(?:time|avg(?:erage)?)?/i)?.[0]
    ?? notes.match(/\btime\s*[:=]?\s*O\([^)]+\)/i)?.[0];
  const spaceHit = notes.match(/\bO\([^)]+\)\s*space/i)?.[0]
    ?? notes.match(/\bspace\s*[:=]?\s*O\([^)]+\)/i)?.[0];
  const all = [...notes.matchAll(/\bO\([^)]+\)/gi)].map(m => m[0]);
  const time = timeHit?.match(/O\([^)]+\)/i)?.[0]
    ?? (all.length ? all[0] : "unclear");
  // Only reuse a lone Big-O for space when notes also mention space.
  const space = spaceHit?.match(/O\([^)]+\)/i)?.[0]
    ?? (all.length >= 2 ? all[1] : "unclear");
  return { time, space };
}

function pickComplexity(fromNotes: { time: string; space: string }, time: string, space: string) {
  return {
    time: fromNotes.time !== "unclear" ? fromNotes.time : time,
    space: fromNotes.space !== "unclear" ? fromNotes.space : space,
  };
}

function patternFromNotes(notes: string) {
  const lower = notes.toLowerCase();
  const hits: [RegExp, string, string][] = [
    [/\bbrute\b|\bnested\b|\bo\(n\^2\)|\bo\(n2\)/, "Nested loops", "Brute Force"],
    [/\btwo\s*ptr|\btwo\s*pointer/, "Two pointers", "Two Pointers"],
    [/\bsliding\s*window/, "Sliding window", "Sliding Window"],
    [/\bdynamic|\bdp\b|\bmemo/, "Dynamic programming", "Dynamic Programming"],
    [/\bhash\s*map|\bunordered_map|\bdict\b/, "Hash map", "Hash Map"],
    [/\bhash\s*set|\bunordered_set/, "Hash set", "Hash Set"],
    [/\bbinary\s*search/, "Binary search", "Binary Search"],
    [/\bbfs\b/, "BFS", "BFS"],
    [/\bdfs\b|\brecursion/, "DFS / recursion", "DFS"],
    [/\bheap\b|\bpriority/, "Heap", "Heap"],
    [/\bstack\b|\bmonotonic/, "Stack", "Stack"],
    [/\bgreedy\b/, "Greedy", "Greedy"],
    [/\bsort/, "Sort then scan", "Sorting"],
  ];
  for (const [re, approach, pattern] of hits) {
    if (re.test(lower)) return { approach, pattern };
  }
  return null;
}

function structuralGuess(learner: string, fromNotes: { time: string; space: string }): TutorReview["used"] {
  const forCount = (learner.match(/\bfor\b/g) || []).length;
  const whileCount = (learner.match(/\bwhile\b/g) || []).length;
  const nestedish = forCount + whileCount >= 2
    && /for[\s\S]{0,120}for|for[\s\S]{0,120}while|while[\s\S]{0,120}for/.test(learner);
  const hasSort = /\bsort\b|\bsorted\b/.test(learner);
  const hasRecursion = /\bdfs\b|\brecurse\b|\brecursive\b/.test(learner)
    || (/\bvoid\s+\w+\s*\(/.test(learner) && /\breturn\s+\w+\s*\(/.test(learner));
  const hasWindow = (/\bl\b|\bleft\b/.test(learner) && /\br\b|\bright\b/.test(learner))
    && (forCount + whileCount >= 1);
  const hasDpTable = /\bvector\s*<[^>]+>\s*\w+\s*\(\s*n|\bdp\s*\[|\bmemo\b/.test(learner);

  if (nestedish && !hasMapLookup(learner) && !hasSetScan(learner)) {
    return { approach: "Nested loops", pattern: "Brute Force", ...pickComplexity(fromNotes, "O(n²)", "O(1)") };
  }
  if (hasDpTable) {
    return { approach: "DP table / memo", pattern: "Dynamic Programming", ...pickComplexity(fromNotes, "O(n)", "O(n)") };
  }
  if (hasWindow) {
    return { approach: "Left/right window", pattern: "Sliding Window", ...pickComplexity(fromNotes, "O(n)", "O(1)") };
  }
  if (hasSort) {
    return { approach: "Sort then scan", pattern: "Sorting", ...pickComplexity(fromNotes, "O(n log n)", "O(1)") };
  }
  if (hasRecursion) {
    return { approach: "DFS / recursion", pattern: "DFS", ...pickComplexity(fromNotes, "O(n)", "O(n)") };
  }
  if (forCount + whileCount >= 1) {
    return { approach: "Single-pass scan", pattern: "Linear Scan", ...pickComplexity(fromNotes, "O(n)", "O(1)") };
  }
  return { approach: "Direct implementation", pattern: "Linear Scan", ...pickComplexity(fromNotes, "O(n)", "O(1)") };
}

/** Infer what the learner used from code fingerprints + optional reference match. */
export function detectUsed(learner: string, notes: string, example?: CppExample): TutorReview["used"] {
  const fromNotes = complexityFromNotes(notes);
  if (!learner) {
    const hinted = patternFromNotes(notes);
    return {
      approach: hinted?.approach ?? "Notes only",
      pattern: hinted?.pattern ?? "Notes",
      time: fromNotes.time,
      space: fromNotes.space,
    };
  }

  if (example) {
    const interview = normalizeCode(example.code);
    const neet = normalizeCode(example.neetcode.code);
    if (sameApproach(learner, interview) || similarity(learner, interview) >= 0.62) {
      return {
        approach: example.name,
        pattern: example.pattern || example.name,
        time: example.time.replace(/\s+average$/, ""),
        space: example.space,
      };
    }
    // Two-pointer stock framing vs min-buy DP interview pick.
    if (hasBuySellPointers(learner) && !hasRunningMinBuy(learner)) {
      return {
        approach: "Buy/sell two pointers",
        pattern: "Two Pointers",
        ...pickComplexity(fromNotes, "O(n)", "O(1)"),
      };
    }
    if (sameApproach(learner, neet) || similarity(learner, neet) >= 0.62) {
      return {
        approach: example.neetcode.name,
        pattern: example.neetcode.pattern || example.neetcode.name,
        time: example.neetcode.time.replace(/\s+average$/, ""),
        space: example.neetcode.space,
      };
    }
  }

  if (hasRunningMinBuy(learner)) {
    return {
      approach: "One-pass min-buy DP",
      pattern: "Dynamic Programming",
      ...pickComplexity(fromNotes, "O(n)", "O(1)"),
    };
  }
  if (hasBuySellPointers(learner)) {
    return {
      approach: "Buy/sell two pointers",
      pattern: "Two Pointers",
      ...pickComplexity(fromNotes, "O(n)", "O(1)"),
    };
  }
  if (hasMapLookup(learner)) {
    return {
      approach: "One-pass hash map",
      pattern: "Hash Map",
      ...pickComplexity(fromNotes, "O(n) average", "O(n)"),
    };
  }
  if (hasSetScan(learner)) {
    return {
      approach: "Hash set scan",
      pattern: "Hash Set",
      ...pickComplexity(fromNotes, "O(n) average", "O(n)"),
    };
  }
  if (/\bqueue\b/.test(learner) && /\bbfs\b/.test(learner)) {
    return { approach: "BFS", pattern: "BFS", ...pickComplexity(fromNotes, "O(n)", "O(n)") };
  }
  if (/\bpriority_queue\b/.test(learner) || /\bheap\b/.test(learner)) {
    return { approach: "Heap", pattern: "Heap", ...pickComplexity(fromNotes, "O(n log n)", "O(n)") };
  }
  if (/\bstack\b/.test(learner)) {
    return { approach: "Stack", pattern: "Stack", ...pickComplexity(fromNotes, "O(n)", "O(n)") };
  }

  const hinted = patternFromNotes(notes);
  if (hinted) {
    return { ...hinted, ...pickComplexity(fromNotes, "O(n)", "O(1)") };
  }
  return structuralGuess(learner, fromNotes);
}

const VAGUE_USED = /\b(custom|unclear|unknown|other|n\/a|none)\b/i;

function finalizeUsed(
  used: TutorReview["used"],
  fallback: TutorReview["used"],
): TutorReview["used"] {
  const approach = VAGUE_USED.test(used.approach) ? fallback.approach : used.approach;
  const pattern = VAGUE_USED.test(used.pattern) ? fallback.pattern : used.pattern;
  const time = VAGUE_USED.test(used.time) || used.time === "unclear" ? fallback.time : used.time;
  const space = VAGUE_USED.test(used.space) || used.space === "unclear" ? fallback.space : used.space;
  return { approach, pattern, time, space };
}

function compareLabel(kind: "Interview" | "NeetCode", name: string, time: string, space: string) {
  const t = prettyComplexity(time.replace(/\s+average$/, ""));
  const s = prettyComplexity(space);
  return `${kind}: ${name} · ${t}/${s}`;
}

/** Offline comparative review used when AI_TUTOR_MOCK=1 or the live gateway is unavailable. */
export function offlineTutorReview(input: {
  code: string;
  notes: string;
  example?: CppExample;
}): TutorReview {
  const learner = normalizeCode(input.code);
  const interview = input.example ? normalizeCode(input.example.code) : "";
  const neet = input.example ? normalizeCode(input.example.neetcode.code) : "";
  const vsInterview = similarity(learner, interview);
  const vsNeet = similarity(learner, neet);
  const best = Math.max(vsInterview, vsNeet);
  const notes = input.notes.trim();
  const notesMentionComplexity = /\b(o\(|time|space|complex)/i.test(notes);
  const used = detectUsed(learner, notes, input.example);
  const comparedTo = {
    interview: input.example
      ? compareLabel("Interview", input.example.name, input.example.time, input.example.space)
      : "No interview reference",
    neetcode: input.example
      ? compareLabel(
        "NeetCode",
        input.example.neetcode.pattern || input.example.neetcode.name,
        input.example.neetcode.time,
        input.example.neetcode.space,
      )
      : null,
  };

  if (!learner && notes) {
    return {
      score: notesMentionComplexity ? 6 : 5,
      verdict: "minor_gaps",
      solutionQuality: "okay",
      focusInterview: true,
      summary: "Notes only — paste code to compare against the interview pick.",
      used,
      strengths: notesMentionComplexity ? ["Notes mention complexity."] : [],
      improvements: ["Paste the submitted code so the tutor can classify the approach."],
      notesFeedback: notesMentionComplexity
        ? "Tie complexity to the data structure you used."
        : "Add time/space and the key invariant.",
      comparedTo,
    };
  }

  const matchesInterview = vsInterview >= 0.62
    || !!(input.example && sameApproach(learner, interview));
  const matchesNeet = vsNeet >= 0.62
    || !!(input.example && sameApproach(learner, neet));
  // Recognized optimal alternate (e.g. stock two-pointers vs min-buy DP) — correct, not interview pick.
  const validAlternate = !matchesInterview && (
    matchesNeet
    || (hasBuySellPointers(learner) && hasRunningMinBuy(interview))
    || (hasRunningMinBuy(learner) && hasBuySellPointers(interview))
  );

  // High score only when the learner matches the interview pick, not merely any correct approach.
  // Matching approach family scores 9 even when notes omit Big-O (feedback only, no dock).
  if (matchesInterview) {
    return {
      score: 9,
      verdict: "solid",
      solutionQuality: "good",
      focusInterview: false,
      summary: "Matches the interview pick — same approach family and complexity.",
      used,
      strengths: [
        "Approach matches interview pick.",
        ...(notesMentionComplexity ? ["Notes cover complexity."] : []),
      ].slice(0, 3),
      improvements: [],
      notesFeedback: notes
        ? (notesMentionComplexity ? null : "Optional: note the time/space tradeoff.")
        : "Jot approach name + Big-O for recall.",
      comparedTo,
    };
  }

  const improvements: string[] = [];
  if (input.example) {
    const pick = `“${input.example.name}” (${input.example.pattern || input.example.name})`;
    improvements.push(
      validAlternate
        ? `Rehearse interview pick ${pick}.`
        : `Study interview pick ${pick}.`,
    );
  }
  if (!notesMentionComplexity) {
    improvements.push("Record time and space in notes.");
  }

  return {
    score: validAlternate
      ? (notesMentionComplexity ? 7 : 6)
      : Math.max(3, Math.min(6, Math.round(3 + best * 4))),
    verdict: validAlternate || improvements.length <= 1 ? "minor_gaps" : "needs_work",
    solutionQuality: validAlternate ? "good" : best >= 0.4 ? "okay" : "weak",
    focusInterview: true,
    summary: validAlternate
      ? `Used ${used.pattern}; correct but not the interview pick.`
      : input.example
        ? `Diverges from interview pick (${input.example.pattern || input.example.name}).`
        : "No bundled references; conservative feedback only.",
    used,
    strengths: validAlternate
      ? [`Valid ${used.pattern} framing (${used.time}/${used.space}).`]
      : best >= 0.4 ? ["Partial overlap with a reference."] : [],
    improvements: improvements.slice(0, 3),
    notesFeedback: notes
      ? (notesMentionComplexity ? null : "Add invariant + complexity to notes.")
      : "Add brief notes for the next review.",
    comparedTo,
  };
}

export type TutorNotice = {
  kind: "offline";
  message: string;
};

function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error ?? "");
}

export function tutorUnavailableMessage(error: unknown, mode: "demo" | "owner") {
  const message = errorText(error);
  if (/api key|authentication|unauthorized|401|403|oidc|AI_GATEWAY/i.test(message)) {
    return mode === "demo"
      ? "Set AI_GATEWAY_API_KEY locally to use the live free AI Gateway tutor."
      : "AI Gateway auth failed on this deployment. Showing offline review when available.";
  }
  if (/credit|quota|billing|insufficient|rate limit|429/i.test(message)) {
    return "AI Gateway rate limit reached. Try again shortly.";
  }
  return null;
}

function offlineNotice(reason: "mock" | "missing_key" | "error"): TutorNotice {
  if (reason === "mock") {
    return { kind: "offline", message: "Using the offline comparative tutor (AI_TUTOR_MOCK=1)." };
  }
  if (reason === "missing_key") {
    return {
      kind: "offline",
      message: "No AI Gateway credentials here. Showing an offline review against your bundled references. On Vercel, OIDC is used automatically; locally set AI_GATEWAY_API_KEY.",
    };
  }
  return {
    kind: "offline",
    message: "Live AI Gateway tutor was unavailable. Showing an offline review against your bundled references.",
  };
}

/** Live gateway: API key locally; on Vercel, OIDC is automatic (no env key required). */
function canAttemptLiveGateway() {
  if (process.env.AI_GATEWAY_API_KEY?.trim()) return true;
  if (process.env.VERCEL_OIDC_TOKEN?.trim()) return true;
  // Deployed on Vercel — AI SDK authenticates via platform OIDC.
  return process.env.VERCEL === "1";
}

function withDetectedUsed(
  review: TutorReview,
  input: { code: string; notes: string; example?: CppExample },
): TutorReview {
  const fallback = detectUsed(normalizeCode(input.code), input.notes, input.example);
  return { ...review, used: finalizeUsed(review.used, fallback) };
}

export async function reviewWithTutor(input: {
  title: string;
  slug: string;
  difficulty: string;
  topic?: string | null;
  language: string;
  code: string;
  notes: string;
  example?: CppExample;
}) {
  if (process.env.AI_TUTOR_MOCK === "1") {
    return {
      review: offlineTutorReview(input),
      model: "offline-mock" as const,
      notice: offlineNotice("mock"),
    };
  }

  if (!canAttemptLiveGateway()) {
    return {
      review: offlineTutorReview(input),
      model: "offline-fallback" as const,
      notice: offlineNotice("missing_key"),
    };
  }

  try {
    const { output } = await generateText({
      // String model IDs route through Vercel AI Gateway by default.
      model: TUTOR_MODEL,
      maxOutputTokens: 500,
      temperature: 0.2,
      instructions,
      prompt: buildTutorPrompt(input),
      output: Output.object({
        name: "TutorReview",
        description: "Structured tutor feedback for a LeetCode attempt",
        schema: tutorReview,
      }),
    });

    // Enforce the no-hallucinated-improvements contract even if the model slips.
    const base = output.verdict === "solid"
      ? { ...output, improvements: [] as string[] }
      : output;
    return { review: withDetectedUsed(base, input), model: TUTOR_MODEL };
  } catch (error) {
    if (process.env.AI_TUTOR_MOCK === "0") throw error;
    console.error("tutor gateway failed", error);
    return {
      review: offlineTutorReview(input),
      model: "offline-fallback" as const,
      notice: offlineNotice("error"),
    };
  }
}
