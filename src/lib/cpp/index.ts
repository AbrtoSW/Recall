import arrays from "./arrays";
import trees from "./trees";
import graphs from "./graphs";
import dp from "./dp";
import greedy from "./greedy";
import siteBundle from "./neetcode-site.json";

type Implementation = {
  name: string;
  time: string;
  space: string;
  code: string;
};

export type NeetcodeApproach = Implementation & {
  pattern: string;
  best: boolean;
};

export type CppExample = Implementation & {
  approach: string;
  /** NeetCode Best pattern this interview pick is meant to rehearse. */
  pattern?: string;
  /** Optional hand-authored rationale; otherwise interviewWhy() synthesizes one. */
  why?: string;
  neetcode: Implementation & {
    file: string;
    comparison: string;
    url?: string;
    pattern?: string;
    approaches?: NeetcodeApproach[];
  };
};

type SiteApproach = {
  name: string;
  pattern: string;
  time?: string | null;
  space?: string | null;
  code: string;
  best: boolean;
};

type SiteSolution = {
  slug: string;
  url: string;
  name?: string | null;
  pattern?: string | null;
  time?: string | null;
  space?: string | null;
  code: string;
  approaches?: SiteApproach[];
};

const siteCodes = new Map(
  Object.entries((siteBundle as { solutions: Record<string, SiteSolution> }).solutions)
    .map(([slug, item]) => [slug, item] as const),
);

// Only the current example crosses the server/client boundary.
const groups: Record<string, CppExample>[] = [arrays, trees, graphs, dp, greedy];
const examples = new Map(
  groups.flatMap(group => Object.entries(group).map(([slug, example]) => {
    const site = siteCodes.get(slug);
    if (!site?.code) return [slug, example] as const;
    const bestCode = alignToLeetCode(site.code, example.code, example.neetcode.code);
    const approaches = (site.approaches?.length ? site.approaches : [{
      name: site.name || example.neetcode.name,
      pattern: site.pattern || example.neetcode.name,
      time: site.time,
      space: site.space,
      code: site.code,
      best: true,
    }]).map((item, index, list) => {
      const aligned = alignToLeetCode(item.code, example.code, example.neetcode.code);
      // Interval-incompatible site bodies fall back to the previous NeetCode
      // adaptation; keep that only on the best row so other approaches stay distinct.
      const code = aligned === example.neetcode.code && !item.best
        ? item.code.trim()
        : aligned;
      return {
        name: cleanLabel(item.name) || `Approach ${index + 1}`,
        pattern: cleanLabel(item.pattern) || "Other",
        time: cleanComplexity(item.time) || example.neetcode.time,
        space: cleanComplexity(item.space) || example.neetcode.space,
        code,
        best: item.best || index === list.length - 1,
      } satisfies NeetcodeApproach;
    });
    const best = approaches.find(item => item.best) ?? approaches[approaches.length - 1];
    return [slug, {
      ...example,
      // Interview pick rehearses the same pattern family as NeetCode Best.
      pattern: example.pattern || best.pattern,
      neetcode: {
        ...example.neetcode,
        name: best.name,
        pattern: best.pattern,
        time: best.time,
        space: best.space,
        url: site.url,
        code: bestCode,
        comparison: alignComparison(example.neetcode.comparison, example.name, best),
        approaches,
      },
    }] as const;
  })),
);

export function cppExample(slug: string) {
  return examples.get(slug);
}

export type ApproachOption = {
  key: string;
  label: string;
  name: string;
  pattern?: string;
  time: string;
  space: string;
  code: string;
  best?: boolean;
};

export function buildApproachOptions(example: CppExample): ApproachOption[] {
  const approaches = example.neetcode.approaches?.length
    ? example.neetcode.approaches
    : [{
        name: example.neetcode.name,
        pattern: example.neetcode.pattern || example.neetcode.name,
        time: example.neetcode.time,
        space: example.neetcode.space,
        code: example.neetcode.code,
        best: true,
      }];
  const interviewPattern = example.pattern
    || approaches.find(item => item.best)?.pattern
    || example.neetcode.pattern
    || undefined;
  return [
    {
      key: "interview",
      label: "Interview pick",
      name: example.name,
      pattern: interviewPattern,
      time: example.time,
      space: example.space,
      code: example.code,
    },
    ...approaches.map((item, index) => ({
      key: `neet-${index}`,
      label: "NeetCode",
      name: item.name,
      pattern: item.pattern,
      time: item.time,
      space: item.space,
      code: item.code,
      best: item.best,
    })),
  ];
}

export function approachOptionLabel(row: ApproachOption) {
  const badges = [
    row.label,
    row.pattern && row.pattern !== row.name ? row.pattern : null,
    row.best ? "Best" : null,
  ].filter(Boolean).join(" · ");
  return `${badges}: ${row.name} (${row.time} / ${row.space})`;
}

export type InterviewWhy = {
  headline: string;
  reasons: string[];
};

/** Structured rationale for why this problem’s interview pick is the one to rehearse. */
export function interviewWhy(example: CppExample): InterviewWhy {
  if (example.why?.trim()) {
    return {
      headline: `Interview pick: ${example.name}`,
      reasons: [example.why.trim()],
    };
  }

  const pattern = example.pattern || example.neetcode.pattern || example.name;
  const others = (example.neetcode.approaches ?? [])
    .filter(item => !item.best)
    .map(item => item.pattern || item.name)
    .filter((label, index, list) => label && list.indexOf(label) === index)
    .slice(0, 3);
  const matchesBest = !example.pattern
    || !example.neetcode.pattern
    || example.pattern.toLowerCase() === example.neetcode.pattern.toLowerCase();

  const reasons: string[] = [];
  reasons.push(
    matchesBest
      ? `Best match: this is the interview choice because it is NeetCode Best (${pattern}) — lead with this when asked.`
      : `Interview framing: rehearse ${pattern} in C++23 (NeetCode Best is labeled ${example.neetcode.pattern}).`,
  );
  if (others.length) {
    reasons.push(
      `Not ${others.join(" / ")}: those can also pass tests, but interviews expect the Best pattern (${pattern}).`,
    );
  }
  reasons.push(
    `C++23 style: memorize this body (${example.time} / ${example.space}) — modern semantics, not a legacy rewrite of NeetCode.`,
  );
  if (example.neetcode.comparison?.trim()) {
    reasons.push(`Vs NeetCode: ${example.neetcode.comparison.trim()}`);
  }

  return {
    headline: `Why “${example.name}” is the interview pick`,
    reasons,
  };
}

/** NeetCode.io sometimes uses its own problem API names; map back to LeetCode. */
function alignToLeetCode(siteCode: string, interviewCode: string, previousNeetcode: string) {
  let code = siteCode.trim();
  // Prefer the previous LeetCode-compatible body when the site still uses
  // premium Interval helpers that our LeetCode cases don't call.
  if (/\bInterval\b/.test(code) && !/\bInterval\b/.test(previousNeetcode)
    && /\bvector\s*<\s*vector\s*<\s*int\s*>\s*>/.test(previousNeetcode)) {
    return previousNeetcode;
  }
  const interviewClass = primaryClass(interviewCode) || primaryClass(previousNeetcode);
  const siteClass = primaryClass(code);
  if (interviewClass && siteClass && interviewClass !== siteClass
    && interviewClass !== "Solution") {
    code = renameClass(code, siteClass, interviewClass);
  }
  if ((/\bclass\s+Codec\b/.test(interviewCode) || /\bclass\s+Codec\b/.test(previousNeetcode))
    && /\bclass\s+Solution\b/.test(code)
    && /\bencode\s*\(/.test(code) && /\bdecode\s*\(/.test(code)) {
    code = renameClass(code, "Solution", "Codec");
  }
  const interviewMethods = publicMethods(codeForClass(interviewCode, interviewClass));
  const siteMethods = publicMethods(codeForClass(code, primaryClass(code)));
  if (interviewMethods.length === 1 && siteMethods.length === 1
    && interviewMethods[0] !== siteMethods[0]) {
    code = renameIdentifier(code, siteMethods[0], interviewMethods[0]);
  }
  return code;
}

function primaryClass(code: string) {
  const names = [...code.matchAll(/\bclass\s+(\w+)\b/g)].map(match => match[1]);
  if (!names.length) return null;
  // Prefer the LeetCode entry class over helper nodes (TrieNode, ListNode, …).
  const preferred = names.find(name => !/(?:Node|Node\d+)$/i.test(name) || names.length === 1);
  return preferred ?? names[names.length - 1];
}

function codeForClass(code: string, name: string | null) {
  if (!name) return code;
  const match = code.match(new RegExp(`\\bclass\\s+${name}\\b[\\s\\S]*`));
  return match?.[0] ?? code;
}

function publicMethods(code: string) {
  const name = primaryClass(code);
  if (!name) return [] as string[];
  const match = code.match(new RegExp(`\\bclass\\s+${name}\\b[\\s\\S]*?\\{([\\s\\S]*)`));
  if (!match) return [] as string[];
  return [...match[1].matchAll(
    /(?:^|\n)[ \t]*(?:[\w:<>,\s\*&]+?)\s+(\w+)\s*\([^;]*\)\s*(?:const\s*)?\{/g,
  )]
    .map(item => item[1])
    .filter(method => method !== name && !["if", "for", "while", "switch", "catch"].includes(method));
}

function renameClass(code: string, from: string, to: string) {
  return code
    .replace(new RegExp(`\\bclass\\s+${from}\\b`), `class ${to}`)
    .replace(new RegExp(`\\b${from}\\s*\\(`, "g"), `${to}(`)
    .replace(new RegExp(`\\b${from}\\s*::`, "g"), `${to}::`);
}

function renameIdentifier(code: string, from: string, to: string) {
  return code.replace(new RegExp(`\\b${from}\\b`, "g"), to);
}

function cleanLabel(value?: string | null) {
  if (!value) return null;
  const text = value.trim();
  return text && !text.startsWith("-") ? text : null;
}

function cleanComplexity(value?: string | null) {
  if (!value) return null;
  const text = value.trim();
  if (!text || text === "-" || !/[Oo]\(/.test(text) || /time complexity/i.test(text)) return null;
  return text.startsWith("O") || text.startsWith("o") ? text.replace(/^o/, "O") : `O(${text})`.replace(/^O\(O\(/, "O(");
}

/** Keep authored comparisons, but always name NeetCode Best when the text still describes an older approach. */
function alignComparison(comparison: string, interviewName: string, best: NeetcodeApproach) {
  const text = comparison.trim();
  const needle = best.pattern.toLowerCase();
  const alreadyNamesBest = text.toLowerCase().includes(needle)
    || text.toLowerCase().includes(best.name.toLowerCase())
    || /\bbest\b/i.test(text);
  if (alreadyNamesBest) return text;
  return `${text} NeetCode Best is ${best.pattern} (${best.name}); rehearse that pattern with the interview pick (${interviewName}).`;
}
