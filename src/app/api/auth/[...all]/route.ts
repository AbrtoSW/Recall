import { getAuth } from "../../../../lib/auth";

async function handle(request: Request) {
  const path = new URL(request.url).pathname;
  const site = request.headers.get("sec-fetch-site");
  if (request.method === "POST" && site !== null && site !== "none" && site !== "same-origin") {
    return new Response(null, { status: 403 });
  }

  // Account-management endpoints are not part of this single-owner app.
  const callback = request.method === "GET" && path === "/api/auth/callback/github";
  const action = request.method === "POST" &&
    (path === "/api/auth/sign-in/social" || path === "/api/auth/sign-out");
  if (!callback && !action) return new Response(null, { status: 404 });

  const context = getAuth();
  if (typeof context === "string") return new Response(null, { status: 404 });
  const response = await context.auth.handler(request);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export { handle as GET, handle as POST };
