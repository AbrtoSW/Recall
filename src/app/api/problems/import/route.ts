import { access } from "@/lib/auth";
import { catalog } from "@/lib/catalog";
import { readJson } from "@/lib/request";
import { submission } from "@/lib/submission";
import { dayKey } from "@/lib/scheduler";
import { ConflictError, importSolution } from "@/db";

export async function POST(req: Request) {
  const error = (status: number, message: string) => Response.json({ error: message }, { status });
  const mode = await access();
  if (mode !== "owner" && mode !== "demo") return error(401, "Sign in to import a submission.");
  const entry = await readJson(req, submission);
  if (typeof entry === "number") return error(entry, "Check the date, language, code and rating.");
  const problem = catalog.find(p => p.slug === entry.slug);
  if (!problem || entry.date > dayKey()) return error(400, "Choose a roadmap problem and a submission date through today.");
  try {
    await importSolution(problem, entry);
    return Response.json({ slug: problem.slug });
  } catch (err) {
    if (err instanceof ConflictError) return error(409, "Existing history or an inactive problem prevented this import. No changes were saved.");
    return error(500, "Could not save the submission.");
  }
}
