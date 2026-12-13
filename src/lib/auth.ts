import { betterAuth } from "better-auth";
import { isAPIError } from "better-auth/api";
import { getSessionCookie } from "better-auth/cookies";
import { headers } from "next/headers";
import { Pool } from "pg";
import { authConfig, isOwner, rateLimit } from "./auth-policy";

type Config = Exclude<ReturnType<typeof authConfig>, string>;

function createAuth(config: Config) {
  return betterAuth({
    database: new Pool({ connectionString: config.database, max: 3 }),
    baseURL: config.origin,
    secret: config.secret,
    socialProviders: {
      github: { clientId: config.clientId, clientSecret: config.clientSecret },
    },
    user: {
      // Better Auth runs this for both first-time and returning OAuth users.
      validateUserInfo({ source }) {
        const identity = source.oauth;
        if (source.method !== "oauth" || source.action === "link-account" ||
            !isOwner(config.ownerId, identity?.providerId, identity?.profile?.id)) {
          return { error: "access_denied" };
        }
      },
    },
    account: { accountLinking: { enabled: false }, encryptOAuthTokens: true },
    session: { cookieCache: { enabled: false }, disableSessionRefresh: true },
    advanced: {
      useSecureCookies: config.secure,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: config.secure },
    },
    rateLimit,
    onAPIError: { errorURL: `${config.origin}/` },
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  const config = authConfig(process.env);
  if (typeof config === "string") return config;
  instance ??= createAuth(config);
  return { auth: instance, ownerId: config.ownerId };
}

export async function access(): Promise<"demo" | "owner" | "guest" | "unconfigured"> {
  const context = getAuth();
  if (typeof context === "string") return context;
  const requestHeaders = await headers();
  if (!getSessionCookie(requestHeaders)) return "guest";

  // listUserAccounts validates the session and loads its linked accounts from
  // Postgres on every call. Never treat a Better Auth user ID as a GitHub ID.
  try {
    const accounts = await context.auth.api.listUserAccounts({ headers: requestHeaders });
    return accounts.length === 1 &&
      isOwner(context.ownerId, accounts[0].providerId, accounts[0].accountId)
      ? "owner"
      : "guest";
  } catch (error) {
    if (isAPIError(error) && error.statusCode === 401) return "guest";
    throw error;
  }
}
