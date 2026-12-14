import { access } from "@/lib/auth";
import { catalog } from "@/lib/catalog";
import { cppExample } from "@/lib/cpp";
import {
  reviewWithTutor, tutorCooldown, tutorRequest, tutorUnavailableMessage,
} from "@/lib/tutor";

function error(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

async function readBody(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site !== null && !["same-origin", "none"].includes(site)) return 403 as const;
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return 415 as const;
  const reader = req.body?.getReader();
  if (!reader) return 400 as const;
  const decoder = new TextDecoder();
  let text = "", size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 256 * 1024) {
      await reader.cancel();
      return 413 as const;
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    return tutorRequest.parse(JSON.parse(text + decoder.decode()));
  } catch {
    return 400 as const;
  }
}

export async function POST(req: Request, context: RouteContext<"/api/problems/[slug]/tutor">) {
  const mode = await access();
  if (mode !== "demo" && mode !== "owner") return error(401, "Sign in again to ask the tutor.");

  const { slug } = await context.params;
  const wait = tutorCooldown(`${mode}:${slug}`);
  if (wait > 0) return error(429, `Wait ${wait}s before asking the tutor again.`);

  const body = await readBody(req);
  if (typeof body === "number") {
    return error(body, body === 400
      ? "Add code or notes before asking the tutor."
      : "Check the request and try again.");
  }

  const problem = catalog.find(p => p.slug === slug);
  if (!problem && !slug.match(/^[a-z0-9-]{1,160}$/)) return error(400, "Unknown problem.");

  try {
    const result = await reviewWithTutor({
      title: problem?.title ?? slug,
      slug,
      difficulty: problem?.difficulty ?? "Medium",
      topic: problem?.topic,
      language: body.language,
      code: body.code,
      notes: body.notes,
      example: cppExample(slug),
    });
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    const known = tutorUnavailableMessage(e, mode);
    if (known) return error(503, known);
    console.error("tutor failed", e);
    return error(500, "The tutor could not finish this review. Try again.");
  }
}
