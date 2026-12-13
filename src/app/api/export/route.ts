import { access } from "@/lib/auth";
import { backup } from "@/db";

export async function GET() {
  const mode = await access();
  if (mode !== "demo" && mode !== "owner") return new Response(null, { status: 401 });
  return Response.json(await backup(), {
    headers: {
      "Content-Disposition": `attachment; filename="recall-${new Date().toISOString().slice(0,10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
