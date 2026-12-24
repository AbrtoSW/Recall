import type { ChatGPTClient } from "@siwc/local";
import { PlanLogin, localPlanRequest, planError, planRequest } from "@/lib/chatgpt-plan";
import { readJson } from "@/lib/request";

const local = globalThis as typeof globalThis & {
  recallPlan?: Promise<ChatGPTClient>;
  recallPlanBusy?: boolean;
  recallLogin?: PlanLogin;
};

async function createClient() {
  const { createChatGPT } = await import("@siwc/local");
  const { Dpapi, isPlatformSupported } = await import("@primno/dpapi");
  return createChatGPT({
    appName: "Recall",
    appId: "recall-study",
    sendHostId: true,
    redirectPort: 0,
    credentialEncryption: {
      id: "windows-dpapi-v1",
      isAvailable: () => isPlatformSupported,
      encrypt: text => Dpapi.protectData(Buffer.from(text, "utf8"), null, "CurrentUser"),
      decrypt: data => Buffer.from(Dpapi.unprotectData(data, null, "CurrentUser")).toString("utf8"),
    },
  });
}

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development" || !localPlanRequest(req, process.env, process.platform)) {
    return new Response(null, { status: 404 });
  }
  const input = await readJson(req, planRequest);
  if (typeof input === "number") return json({ error: "Check your code and usage confirmation." }, input);
  if (local.recallPlanBusy) return json({ error: "Finish the current ChatGPT request first." }, 409);
  const exclusive = input.action !== "status";
  if (exclusive) local.recallPlanBusy = true;
  try {
    local.recallPlan ??= createClient().catch(error => {
      delete local.recallPlan;
      throw error;
    });
    local.recallLogin ??= new PlanLogin();
    const result = await local.recallLogin.handle(await local.recallPlan, input, req.signal);
    return json(result, "connecting" in result ? 202 : "limited" in result ? 429 : "error" in result ? 409 : 200);
  } catch (error) {
    return json({ error: input.action === "disconnect"
      ? "Couldn't confirm disconnection. Check Recall in ChatGPT settings." : planError(error) }, 502);
  } finally {
    if (exclusive) local.recallPlanBusy = false;
  }
}
