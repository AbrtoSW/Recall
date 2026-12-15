import { generateText, Output } from "ai";
import { z } from "zod";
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
  summary: z.string().max(480),
  strengths: z.array(z.string().max(240)).max(4),
  improvements: z.array(z.string().max(280)).max(4),
  notesFeedback: z.string().max(400).nullable(),
  comparedTo: z.object({
    interview: z.string().max(320),
    neetcode: z.string().max(320).nullable(),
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

const instructions = `You are a concise interview tutor for a personal LeetCode tracker.
Review the learner's solution and notes. Do not write replacement code or full rewrites.
Compare only against the interview pick and NeetCode adaptation provided in the prompt.
If those references are missing, stay conservative and do not invent an "optimal" solution.

Rules:
- Prefer honesty over helpfulness. If the solution is already solid or equivalent to the references, set verdict to "solid", keep improvements as [], and say so clearly.
- Do not invent improvements, micro-optimizations, or style nits when there is little to improve.
- improvements may only list real gaps versus the provided references or clear correctness/complexity issues.
- notesFeedback should coach the notes for interview recall; null if notes are absent or already good.
- Keep every string short and concrete. No fluff, no motivational filler, no hallucinated LeetCode acceptance claims.
- score is 1–10 for interview readiness of this attempt, not personality.`;

function normalizeCode(code: string) {
  return code.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\b(ssize|nums\.size\(\)|n)\b/g, "n")
    .replace(/\b(unordered_map|hash_map|hashmap)\b/gi, "map")
    .replace(/\b(unordered_set|hash_set|hashset)\b/gi, "set")
    .replace(/\b(complement|needed|diff|target\s*-\s*\w+)\b/gi, "complement")
    .replace(/\b(seen|index|mp)\b/gi, "store")
    .replace(/\s+/g, " ").trim().toLowerCase();
}

function similarity(a: string, b: string) {
  if (!a || !b) return 0;
  const left = new Set(a.split(/[^a-z0-9_]+/).filter(Boolean));
  const right = new Set(b.split(/[^a-z0-9_]+/).filter(Boolean));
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

function sameApproach(learner: string, reference: string) {
  if (!learner || !reference) return false;
  if (hasMapLookup(learner) && hasMapLookup(reference)) return true;
  if (hasSetScan(learner) && hasSetScan(reference)) return true;
  const markers = [
    ["dp", "vector"],
    ["queue", "bfs"],
    ["stack"],
    ["priority_queue", "heap"],
  ];
  return markers.some(group =>
    group.every(token => learner.includes(token) && reference.includes(token)),
  );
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

  if (!learner && notes) {
    return {
      score: notesMentionComplexity ? 6 : 5,
      verdict: "minor_gaps",
      summary: "Notes only — no code to compare against the bundled references.",
      strengths: notesMentionComplexity ? ["Notes mention complexity."] : [],
      improvements: ["Add the code you submitted so the tutor can check it against the references."],
      notesFeedback: notesMentionComplexity
        ? "Keep tying the complexity claim to the concrete data structure you used."
        : "Add time/space complexity and the key invariant you relied on.",
      comparedTo: {
        interview: input.example
          ? `Interview pick is “${input.example.name}”; no learner code to compare.`
          : "No bundled reference for this problem.",
        neetcode: input.example
          ? `NeetCode file ${input.example.neetcode.file} was available but unused without code.`
          : null,
      },
    };
  }

  const aligned = best >= 0.55
    || (input.example && (
      sameApproach(learner, interview) || sameApproach(learner, neet)
    ));

  if (aligned) {
    return {
      score: notesMentionComplexity || !notes ? 9 : 8,
      verdict: "solid",
      summary: "Your solution lines up with the bundled interview/NeetCode approaches. No meaningful gap to invent.",
      strengths: [
        "Core approach matches a provided reference.",
        ...(notesMentionComplexity ? ["Notes already cover complexity."] : []),
      ].slice(0, 4),
      improvements: [],
      notesFeedback: notes
        ? (notesMentionComplexity ? null : "Optional: note the time/space tradeoff you chose.")
        : "Worth jotting the approach name and complexity for interview recall.",
      comparedTo: {
        interview: input.example
          ? `Closest to “${input.example.name}” (${input.example.time} / ${input.example.space}).`
          : "No interview reference bundled.",
        neetcode: input.example
          ? `${input.example.neetcode.comparison}`
          : null,
      },
    };
  }

  const improvements: string[] = [];
  if (input.example && best < 0.4) {
    improvements.push(
      `Study the interview pick “${input.example.name}”: ${input.example.approach}`,
    );
  }
  if (input.example && best >= 0.4 && best < 0.55) {
    improvements.push(input.example.neetcode.comparison);
  }
  if (!notesMentionComplexity) {
    improvements.push("Capture time and space complexity in your notes the way the references do.");
  }

  return {
    score: Math.max(3, Math.min(7, Math.round(4 + best * 5))),
    verdict: improvements.length > 1 ? "needs_work" : "minor_gaps",
    summary: input.example
      ? "Compared against the bundled references; focus only on the gaps listed below."
      : "No bundled references; feedback stays conservative.",
    strengths: best >= 0.4 ? ["Partial overlap with a reference approach."] : [],
    improvements: improvements.slice(0, 4),
    notesFeedback: notes
      ? (notesMentionComplexity ? null : "Expand notes with the invariant and complexity.")
      : "Add brief notes for the next review.",
    comparedTo: {
      interview: input.example
        ? `Interview pick “${input.example.name}” (${input.example.time} / ${input.example.space}).`
        : "No interview reference bundled.",
      neetcode: input.example ? input.example.neetcode.comparison : null,
    },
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

function hasGatewayAuth() {
  return !!(process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim());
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

  if (!hasGatewayAuth()) {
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
      maxOutputTokens: 700,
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
    const review = output.verdict === "solid"
      ? { ...output, improvements: [] as string[] }
      : output;
    return { review, model: TUTOR_MODEL };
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
