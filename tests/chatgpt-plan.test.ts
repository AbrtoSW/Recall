import { test } from "node:test";
import assert from "node:assert/strict";
import { handlePlan, localPlanRequest, PlanLogin, planError, planRequest } from "../src/lib/chatgpt-plan";
import type { SessionState, StreamResponseOptions } from "@siwc/local";

const signal = new AbortController().signal;
const review = { action: "review", slug: "two-sum", code: "return []", language: "Python",
  profile: "local", includedOnlyConfirmed: true } as const;

function mockPlan() {
  let session: SessionState = { status: "disconnected", sharing: false };
  const calls: StreamResponseOptions[] = [];
  return {
    calls,
    getSession: async () => session,
    signIn: async () => session = { status: "connected", profileId: "local", sharing: true },
    disconnect: async () => { session = { status: "disconnected", sharing: false }; },
    cancelSignIn() {},
    listModels: async () => [{ slug: "gpt-6.3-astra", displayName: "Astra" }, { slug: "gpt-6-luna", displayName: "Luna" }],
    streamResponse: async (request: StreamResponseOptions) => {
      calls.push(request);
      return { text: "Check duplicate inputs." };
    },
  };
}

test("the ChatGPT route requires same-origin loopback Windows development", () => {
  const env = { NODE_ENV: "development" };
  const request = (extra = {}) => new Request("http://localhost:3000/api/chatgpt", {
    headers: { host: "localhost:3000", origin: "http://localhost:3000", "sec-fetch-site": "same-origin", ...extra },
  });
  assert.ok(localPlanRequest(request(), env, "win32"));
  for (const other of [{ NODE_ENV: "production" }, { VERCEL: "1" }, { VERCEL_ENV: "preview" }, { DATABASE_URL: "configured" }]) {
    assert.equal(localPlanRequest(request(), { ...env, ...other }, "win32"), false);
  }
  for (const extra of [{ host: "site.example" }, { origin: "http://localhost:5000" },
    { "sec-fetch-site": "cross-site" }, { "x-forwarded-for": "192.168.0.9" }]) {
    assert.equal(localPlanRequest(request(extra), env, "win32"), false);
  }
  assert.equal(localPlanRequest(request(), env, "linux"), false);
});

test("only an explicit, confirmed request to the connected plan can send code", async () => {
  const client = mockPlan();
  for (const extra of [{ includedOnlyConfirmed: false }, { includedOnlyConfirmed: undefined },
    { notes: "private" }, { apiKey: "unused" }, { code: " " }]) {
    assert.equal(planRequest.safeParse({ ...review, ...extra }).success, false);
  }
  await handlePlan(client, review, signal);
  await client.signIn();
  await handlePlan(client, { ...review, profile: "different" }, signal);
  assert.equal(planRequest.safeParse({ ...review, model: "gpt-6.3-astra" }).success, false);
  assert.equal(client.calls.length, 0);
  assert.deepEqual(await new PlanLogin().handle(client, planRequest.parse(review), signal), { feedback: "Check duplicate inputs." });
  assert.deepEqual(JSON.parse(String(client.calls[0].input)), { problem: review.slug, code: review.code, language: review.language });
  assert.equal(client.calls[0].model, "gpt-6-luna");
  client.listModels = async () => [{ slug: "gpt-6.3-astra", displayName: "Astra" }];
  assert.ok("error" in await handlePlan(client, review, signal));
  assert.equal(client.calls.length, 1);
  await handlePlan(client, { action: "disconnect" }, signal);
  await handlePlan(client, review, signal);
  assert.equal(client.calls.length, 1);
});

test("browser login survives the initiating request, reports progress and supports cancel", async () => {
  const login = new PlanLogin();
  const client = mockPlan();
  const original = client.signIn;
  let complete!: () => void;
  client.signIn = () => new Promise((resolve, reject) => {
    complete = () => resolve(original());
    client.cancelSignIn = () => reject({ code: "cancelled" });
  });
  const first = new AbortController();
  assert.deepEqual(await login.handle(client, { action: "connect" }, first.signal), { connecting: true });
  first.abort();
  assert.deepEqual(await login.handle(client, { action: "status" }, signal), { connecting: true });
  await login.handle(client, { action: "cancel" }, signal);
  assert.deepEqual(await login.handle(client, { action: "status" }, signal),
    { connected: false, available: false, message: undefined });
  await login.handle(client, { action: "connect" }, signal);
  complete();
  await new Promise(resolve => setImmediate(resolve));
  const ready = await login.handle(client, { action: "status" }, signal);
  assert.ok("profile" in ready && ready.profile === "local");
});

test("an exhausted subscription stops further reviews and requests offline feedback", async () => {
  const login = new PlanLogin();
  const client = mockPlan();
  await client.signIn();
  client.streamResponse = async request => {
    client.calls.push(request);
    throw { status: 429, code: "subscription_sharing_usage_limit_exceeded" };
  };
  assert.deepEqual(await login.handle(client, review, signal), { limited: true });
  assert.deepEqual(await login.handle(client, { action: "status" }, signal), { limited: true });
  assert.deepEqual(await login.handle(client, review, signal), { limited: true });
  assert.equal(client.calls.length, 1);
});

test("missing permission and plan limits never fall back to API billing", async () => {
  const client = mockPlan();
  client.getSession = async () => ({ status: "connected", sharing: false, profileId: "local" });
  await handlePlan(client, review, signal);
  assert.equal(client.calls.length, 0);
  const active = mockPlan();
  await active.signIn();
  active.streamResponse = async request => {
    active.calls.push(request);
    throw { status: 429, message: "private diagnostic" };
  };
  await assert.rejects(handlePlan(active, review, signal), e => {
    assert.match(planError(e), /limit reached/);
    assert.doesNotMatch(planError(e), /diagnostic/);
    return true;
  });
  assert.equal(active.calls.length, 1);
});
