import { access } from "@/lib/auth";
import { catalog } from "@/lib/catalog";
import { readUpdate } from "@/lib/request";
import { ConflictError, detail, update } from "@/db";

function error(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

export async function POST(req: Request, context: RouteContext<"/api/problems/[slug]">) {
  const mode = await access();
  if (mode !== "demo" && mode !== "owner") return error(401, "Sign in again to save changes.");
  const body = await readUpdate(req);
  if (typeof body === "number") return error(body, "Check the problem and solution fields and try again.");
  const { slug } = await context.params;
  if (slug !== body.problem.slug) return error(400, "Problem mismatch.");
  const problem = catalog.find(p => p.slug === slug) ?? body.problem;
  try {
    await update(problem, body.update);
    return Response.json(await detail(problem), { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    if (e instanceof ConflictError) return error(409, e.message);
    return error(500, "Could not confirm this save. Refresh to check your history.");
  }
}
