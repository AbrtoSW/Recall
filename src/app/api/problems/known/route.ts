import { access } from "@/lib/auth";
import { catalog } from "@/lib/catalog";
import { know } from "@/db";
import { z } from "zod";

function error(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

const body = z.object({
  slugs: z.array(z.string().regex(/^[a-z0-9-]{1,160}$/)).min(1).max(150),
});

export async function POST(req: Request) {
  const mode = await access();
  if (mode !== "demo" && mode !== "owner") return error(401, "Sign in again to save changes.");
  const site = req.headers.get("sec-fetch-site");
  if (site !== null && !["same-origin", "none"].includes(site)) return error(403, "Forbidden.");
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return error(415, "Expected JSON.");
  }
  let parsed: z.infer<typeof body>;
  try {
    parsed = body.parse(await req.json());
  } catch {
    return error(400, "Pick at least one problem to mark as known.");
  }
  const problems = parsed.slugs
    .map(slug => catalog.find(p => p.slug === slug))
    .filter((p): p is NonNullable<typeof p> => !!p);
  if (!problems.length) return error(400, "No matching NeetCode problems.");
  try {
    const result = await know(problems);
    return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return error(500, "Could not mark these as known. Refresh and try again.");
  }
}
