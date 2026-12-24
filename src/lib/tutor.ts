import { z } from "zod";
import { prettyComplexity } from "@/lib/complexity";
import type { CppExample } from "@/lib/cpp";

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
  summary: z.string().max(500),
  evidence: z.string().optional(),
  reasoning: z.string().optional(),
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
    example.code.trim(),
    "```",
    "",
    "NeetCode 150 adaptation:",
    `File: ${example.neetcode.file}`,
    `Name: ${example.neetcode.name}`,
    `Comparison note: ${example.neetcode.comparison}`,
    `Time: ${example.neetcode.time}; Space: ${example.neetcode.space}`,
    "```cpp",
    example.neetcode.code.trim(),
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
    input.code.trim() || "(no code provided)",
    "```",
    "",
    "Learner notes:",
    input.notes.trim() || "(no notes)",
    "",
    "Reference solutions for comparison:",
    referenceBlock(input.example),
  ].join("\n");
}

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
  return /\b(prices?|profit|buy|sell)\b/.test(code) && /\b(while|for)\b/.test(code)
    && (/\bl\b/.test(code) || /\bleft\b/.test(code))
    && (/\br\b/.test(code) || /\bright\b/.test(code));
}

function levelOrder(code: string) {
  return /\b(queue|deque)\b/.test(code) && /\b(popleft|pop|poll)\b/.test(code)
    && /\bleft\b/.test(code) && /\bright\b/.test(code) && /\b(width|level|levels)\b/.test(code);
}

function prefixSuffixProduct(code: string) {
  return /\bsuffix\b/.test(code) && /\*=/.test(code) && (code.match(/\bfor\b/g)?.length ?? 0) === 2
    && /\b(reversed|prefix|productexceptself)\b/.test(code);
}

function sortedMerge(code: string) {
  return /\b(sort|sorted)\b/.test(code) && /\bintervals\b/.test(code)
    && /\bmax\b/.test(code) && /\b(merged|back)\b/.test(code);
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
  if ([levelOrder, prefixSuffixProduct, sortedMerge].some(match => match(learner) && match(reference))) return true;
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
  // Consecutive passes and queue traversal can both contain two loop keywords.
  const nestedish = /\bfor\s*\([^{}]*?\)\s*\{?\s*for\s*\(/.test(learner);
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
  if (forCount + whileCount === 1) {
    return { approach: "Single-pass scan", pattern: "Linear Scan", ...pickComplexity(fromNotes, "O(n)", "O(1)") };
  }
  return { approach: "Insufficient detail", pattern: "Undetermined", ...fromNotes };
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
        space: /\bsorted\s*\(/.test(learner) ? "O(n)" : example.space,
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
    return { ...hinted, ...fromNotes };
  }
  return structuralGuess(learner, fromNotes);
}

function compareLabel(kind: "Interview" | "NeetCode", name: string, time: string, space: string) {
  const t = prettyComplexity(time.replace(/\s+average$/, ""));
  const s = prettyComplexity(space);
  return `${kind}: ${name} · ${t}/${s}`;
}

/** Text comparison only. Never run learner code or send it to an AI provider. */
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

  if (!input.example) {
    return {
      score: 5, verdict: "minor_gaps", solutionQuality: "okay", focusInterview: false,
      summary: "No reference is available for this problem. Trace one example and one boundary case.",
      strengths: [], improvements: ["Check your output against a small example by hand."],
      notesFeedback: null, comparedTo, used,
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
      summary: "The code resembles the interview approach. Trace a boundary case to check the implementation.",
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
      ? `The code resembles a ${used.pattern} alternative to the interview pick.`
      : input.example
        ? `Diverges from interview pick (${input.example.pattern || input.example.name}).`
        : "No bundled references; conservative feedback only.",
    used,
    strengths: validAlternate
      ? [`Recognizable ${used.pattern} pattern.`]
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

function explainSubmission(input: Parameters<typeof buildTutorPrompt>[0]): TutorReview {
  const review = offlineTutorReview(input);
  const { code, example, slug } = input;
  if (!code.trim()) return review;
  const clean = code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  const normalized = normalizeCode(clean);
  const matched = review.verdict === "solid";
  const reference = example && (matched
    ? "This follows the interview pattern. " + example.approach
    : "The interview approach uses " + example.name + ". " + example.approach);
  let summary = matched
    ? "Your code follows the " + review.used.approach + " approach."
    : review.used.approach === "Insufficient detail"
      ? "There isn’t enough structure here to identify an approach reliably."
      : "The closest pattern I recognize in your submission is " + review.used.approach + ".";
  let reasoning = reference;
  let marker = /\b(?:while|if|for|return)\b/;
  if (slug === "two-sum" && hasMapLookup(normalized)) {
    marker = /target\s*-|\.find\(|\b(?:complement|diff|needed)\s+in\b/;
    const lookup = clean.search(/\.(?:find|count|contains|has|get)\s*\(|\b(?:complement|diff|needed)\s+in\b/);
    const store = clean.search(/\.(?:emplace|insert|put|set)\s*\(|\b\w+\[(?:\w+|\w+\[\w+\])\]\s*=(?!=)/);
    summary = "You use a hash map to look up the value that would complete each pair. An average constant-time lookup replaces a second scan.";
    if (lookup >= 0 && store >= 0 && lookup < store) {
      reasoning = "You look up the complement before recording the current index. That order keeps the same index out of both positions and lets two separate 3s make a target of 6.";
    } else if (lookup > store && store >= 0) {
      reasoning = "The map write appears before the lookup. If the current index is eligible, a single 3 could match itself for a target of 6. The interview approach looks up the complement first.";
      review.score = Math.min(review.score, 6);
    }
  } else if (slug === "contains-duplicate" && hasSetScan(normalized)) {
    marker = /\.(?:insert|count|find|contains|has)\(|\bin\s+\w+/;
    summary = "You use a set to remember distinct values. Membership tests let you spot repeats without comparing every pair.";
  } else if (sortedMerge(normalized)) {
    marker = /\bmax\s*\(/;
    summary = "You sort the intervals and extend the last merged endpoint with max. Keeping the larger endpoint protects an outer interval when another sits inside it.";
  } else if (prefixSuffixProduct(normalized)) {
    marker = /suffix/i;
    summary = "You combine two passes with a running suffix product. Multiplying the products on either side leaves the current position out without division.";
  } else if (levelOrder(normalized)) {
    marker = /popleft|\.pop\(|\.poll\(/;
    summary = "Your queue processes the tree breadth first. Children join behind the remaining nodes at the current depth.";
  } else if (hasRunningMinBuy(normalized)) {
    marker = /\bmin\s*\(/;
    summary = "You track a running minimum price and the best profit. That keeps the relevant buying price available as you scan possible sale days.";
  } else if (review.used.pattern === "Brute Force" && /\bfor\b.*\bfor\b/.test(normalized)) {
    marker = /\bfor\b/;
    summary = "Your nested loops revisit candidates for each outer iteration. If both ranges grow with the input, the number of comparisons grows quadratically.";
  } else if (slug === "group-anagrams" && /\b(?:sort|sorted)\s*\(/.test(normalized)) {
    marker = /\b(?:sort|sorted)\s*\(/;
    summary = "You sort each word’s letters to build a grouping key. Words like eat and tea both become aet. With n words of length at most k, sorting costs O(n k log k).";
  } else if (slug === "valid-parentheses" && /\bpop\s*\(/.test(normalized)) {
    marker = /\.pop\s*\(/;
    summary = "You use a stack to keep track of nested brackets. Popping the most recent item first is what distinguishes a properly nested pair like ([]) from a crossed pair like ([)].";
  } else if (/\b(?:sort|sorted)\s*\(/.test(normalized)) {
    marker = /\b(?:sort|sorted)\s*\(/;
    summary = "You put the data in order with a sort. A comparison sort of n items adds O(n log n) work before any later scan.";
  } else if (/\b(?:push|append)\s*\(/.test(normalized) && /\bpop\s*\(/.test(normalized) && review.used.pattern.toLowerCase().includes("stack")) {
    marker = /\.pop\s*\(/;
    summary = "You push unresolved items onto a stack and pop the most recent one first. Each item pushed once can be popped at most once, even inside a loop.";
  }
  const evidence = clean.split("\n").map(line => line.trim()).find(line => !line.startsWith("#") && marker.test(line));
  return { ...review, summary, evidence: evidence?.slice(0, 150), reasoning };
}

export function reviewWithTutor(input: Parameters<typeof buildTutorPrompt>[0]) {
  return {
    review: explainSubmission(input),
    model: "offline",
    notice: {
      kind: "offline",
      message: "Offline comparison. Pattern and complexity are estimates. Check correctness on LeetCode.",
    } satisfies TutorNotice,
    chatPrompt: [
      "Review my interview solution. Check correctness, give a counterexample if needed, explain complexity, and ask one question about the invariant. No replacement code.",
      buildTutorPrompt(input),
    ].join("\n\n"),
  };
}
