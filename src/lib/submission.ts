import { z } from "zod";

export const submission = z.strictObject({
  slug: z.string().regex(/^[a-z0-9-]{1,160}$/),
  date: z.iso.date().refine(day => day >= "2008-01-01"),
  language: z.string().trim().min(1).max(64),
  code: z.string().max(100000).refine(code => !!code.trim()),
  grade: z.literal([1, 2, 3, 4]),
  accepted: z.literal(true),
});
export type SubmissionImport = z.infer<typeof submission>;

const record = z.object({
  titleSlug: z.string().optional(), slug: z.string().optional(),
  statusDisplay: z.string().optional(), status: z.string().optional(),
  lang: z.string().optional(), language: z.string().optional(),
  timestamp: z.union([z.number(), z.string()]).optional(), date: z.string().optional(),
  code: z.string().optional(),
});
const ny = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" });

export function latestAccepted(input: unknown, slug: string) {
  const rows = Array.isArray(input) ? input : [input];
  let latest: { time: number; date: string; language: string; code: string } | undefined;
  for (const row of rows) {
    const parsed = record.safeParse(row);
    if (!parsed.success) continue;
    const r = parsed.data;
    if ((r.titleSlug ?? r.slug) !== slug || (r.statusDisplay ?? r.status)?.trim().toLowerCase() !== "accepted") continue;
    const stamp = String(r.timestamp ?? r.date ?? "");
    const time = /^\d{10}$/.test(stamp) ? Number(stamp) * 1000 : /^\d{13}$/.test(stamp) ? Number(stamp)
      : Date.parse(/^\d{4}-\d\d-\d\d$/.test(stamp) ? stamp + "T12:00Z" : stamp);
    if (!Number.isFinite(time) || (latest && latest.time >= time)) continue;
    latest = { time, date: ny.format(time), language: r.language ?? r.lang ?? "", code: r.code ?? "" };
  }
  return latest;
}

// Read a single selected result. Keep indentation and only remove a gutter
// when the numbers form a complete 1..N sequence.
export function copiedSubmission(text: string) {
  const lines = text.replace(/\r\n?/g, "\n").replaceAll("\u00a0", " ").split("\n");
  const heading = lines.findIndex(line => /^Code(?:\s*[·|•:]\s*.+)?$/i.test(line.trim()));
  const header = lines.slice(0, heading < 0 ? lines.length : heading);
  if (header.filter(line => /^Accepted(?:\s+\d+\s*\/.*)?$/i.test(line.trim())).length !== 1 ||
      header.some(line => /^(Wrong Answer|Time Limit Exceeded|Runtime Error|Compile Error|Memory Limit Exceeded)$/i.test(line.trim()))) return;
  const datePattern = /\b(?:[A-Z][a-z]{2,8} \d{1,2}, \d{4}|\d{4}-\d\d-\d\d)\b/;
  const stamp = (header.find(line => /submitted/i.test(line) && datePattern.test(line)) ??
    header.join("\n")).match(datePattern)?.[0];
  const date = stamp && Date.parse(stamp + " 12:00:00 UTC");
  const body = heading < 0 ? [] : lines.slice(heading + 1);
  const inline = lines[heading]?.split(/[·|•:]/)[1]?.trim();
  const controls = /^(?:[·|•]|Copy|Copy Code|Analyze Complexity|View More|View Less|Auto)$/i;
  function skipControls() {
    while (body.length && (!body[0].trim() || controls.test(body[0].trim()))) body.shift();
  }
  skipControls();
  const lang = /^(C\+\+|C#|C|Python3?|Java|JavaScript|TypeScript|Go|Rust|Swift|Kotlin|Ruby|PHP|Scala|Dart|Racket|Elixir|Erlang|MySQL|PostgreSQL)(?:\s*[·|•].*)?$/i;
  const language = inline?.match(lang)?.[1] ?? body[0]?.trim().match(lang)?.[1] ?? "";
  if (language && !inline) body.shift();
  skipControls();
  const footer = body.findIndex(line => /^(?:More challenges|More Challenges|Related Problems|Similar Questions|All Submissions|View More|View Less|Analyze Complexity|Testcase|Test Result)$/.test(line.trim()));
  if (footer >= 0) body.splice(footer);
  while (body.length && !body.at(-1)?.trim()) body.pop();
  let gutter = 0;
  while (body[gutter]?.trim() === String(gutter + 1)) gutter++;
  if (gutter >= 3) body.splice(0, gutter);
  const numbered = body.length > 1 && body.every((line, i) => line.match(/^\s*(\d+)[ \t]/)?.[1] === String(i + 1));
  const code = numbered ? body.map(line => line.replace(/^\s*\d+[ \t]/, "")) : body;
  return { date: date && Number.isFinite(date) ? ny.format(date) : "", language, code: code.join("\n").trimEnd() };
}
