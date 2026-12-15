import { z } from "zod";

export const metadata = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,160}$/),
  title: z.string().trim().min(1).max(160),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  topic: z.string().trim().min(1).max(80),
});

export const payload = z.object({
  problem: metadata,
  update: z.object({
    revision: z.int().nonnegative(),
    solutionId: z.uuid().optional(),
    grade: z.literal([1, 2, 3, 4]).optional(),
    solution: z.object({
      code: z.string().max(100000),
      language: z.string().max(64),
      notes: z.string().max(20000),
    }).refine(v => v.code.trim() || v.notes.trim()).optional(),
    bestId: z.uuid().nullable().optional(),
    deleteAttemptRevision: z.int().positive().optional(),
  }).refine(v => {
    if (v.deleteAttemptRevision !== undefined) {
      return v.revision > 0 && !v.grade && !v.solution && !v.solutionId && v.bestId === undefined;
    }
    if (v.solutionId) return v.grade && !v.solution && v.bestId === undefined;
    if (v.bestId !== undefined) return v.revision > 0 && !v.grade && !v.solution;
    return v.grade || v.solution;
  }),
});

export async function readUpdate(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site !== null && !["same-origin", "none"].includes(site)) return 403;
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return 415;
  const reader = req.body?.getReader();
  if (!reader) return 400;
  const decoder = new TextDecoder();
  let text = "", size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 512 * 1024) {
      await reader.cancel();
      return 413;
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    return payload.parse(JSON.parse(text + decoder.decode()));
  } catch {
    return 400;
  }
}
