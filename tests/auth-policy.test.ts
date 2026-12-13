import assert from "node:assert/strict";
import test from "node:test";
import { authConfig, isOwner } from "../src/lib/auth-policy";

const production = {
  NODE_ENV: "production",
  VERCEL: "1",
  VERCEL_ENV: "production",
  DATABASE_URL: "postgresql://localhost/tracker",
  BETTER_AUTH_URL: "https://tracker.example",
  BETTER_AUTH_SECRET: "x".repeat(32),
  GITHUB_CLIENT_ID: "client",
  GITHUB_CLIENT_SECRET: "secret",
  GITHUB_OWNER_ID: "123",
};

test("only the GitHub owner matches at OAuth sign-in and linked-account lookup", () => {
  assert.ok(isOwner("123", "github", 123));
  assert.ok(isOwner("123", "github", "123"));
  assert.equal(isOwner("123", "other", "123"), false);
  assert.equal(isOwner("124", "github", "123"), false);
  for (const id of ["0123", "123 ", "1.23e2", "username", "", "0", "9007199254740993"]) {
    assert.equal(isOwner(id, "github", id), false);
    assert.equal(isOwner("123", "github", id), false);
  }
});

test("demo is isolated to local development without a database", () => {
  const local = { NODE_ENV: "development" };
  assert.equal(authConfig(local), "demo");
  assert.equal(authConfig({ ...local, DATABASE_URL: production.DATABASE_URL }), "unconfigured");
  assert.equal(authConfig({ ...local, VERCEL: "1" }), "unconfigured");
  assert.equal(authConfig({ NODE_ENV: "production" }), "unconfigured");
});

test("preview and incomplete deployments fail closed, even with some valid settings", () => {
  assert.equal(typeof authConfig(production), "object");
  assert.equal(authConfig({ ...production, VERCEL_ENV: "preview" }), "unconfigured");
  assert.equal(authConfig({ ...production, VERCEL_ENV: undefined }), "unconfigured");
  for (const key of Object.keys(production).filter(k => !["NODE_ENV", "VERCEL", "VERCEL_ENV"].includes(k))) {
    assert.equal(authConfig({ ...production, [key]: undefined }), "unconfigured", key);
  }
  assert.equal(authConfig({ ...production, GITHUB_OWNER_ID: "username" }), "unconfigured");
  assert.equal(authConfig({ ...production, BETTER_AUTH_SECRET: "short" }), "unconfigured");
  assert.equal(authConfig({ ...production, BETTER_AUTH_URL: "http://tracker.example" }), "unconfigured");
});
