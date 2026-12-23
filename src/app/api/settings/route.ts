import { ConflictError, updateSettings } from "@/db";
import { access } from "@/lib/auth";
import { readJson, settingsPayload } from "@/lib/request";

export async function POST(req: Request) {
  const mode = await access();
  if (mode !== "demo" && mode !== "owner") return new Response(null, { status: 401 });
  const change = await readJson(req, settingsPayload);
  if (typeof change === "number") return new Response(null, { status: change });
  try {
    await updateSettings(change);
    return new Response(null, { status: 204 });
  } catch (error) {
    return new Response(null, { status: error instanceof ConflictError ? 409 : 500 });
  }
}
