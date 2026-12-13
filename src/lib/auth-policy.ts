type Environment = Record<string, string | undefined>;

export function isPreview(env: Environment) {
  return Boolean(env.VERCEL || env.VERCEL_ENV) && env.VERCEL_ENV !== "production";
}

function validId(value: string) {
  return /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));
}

// GitHub returns a JSON number; Better Auth stores its decimal string.
export function isOwner(ownerId: string, provider: unknown, id: unknown) {
  return provider === "github" && validId(ownerId) &&
    (id === ownerId || id === Number(ownerId));
}

export function authConfig(env: Environment) {
  if (isPreview(env)) return "unconfigured";
  const database = env.DATABASE_URL;
  const local = env.NODE_ENV === "development" && !env.VERCEL && !env.VERCEL_ENV;
  if (local && !database) return "demo";

  const ownerId = env.GITHUB_OWNER_ID;
  const clientId = env.GITHUB_CLIENT_ID;
  const clientSecret = env.GITHUB_CLIENT_SECRET;
  const secret = env.BETTER_AUTH_SECRET;
  const url = env.BETTER_AUTH_URL;
  if (!database?.trim() || !ownerId || !validId(ownerId) ||
      !clientId?.trim() || !clientSecret?.trim() || !secret || secret.trim().length < 32 ||
      !url || !URL.canParse(url)) return "unconfigured";

  const { origin, protocol } = new URL(url);
  const secure = protocol === "https:";
  if (url !== origin && url !== `${origin}/`) return "unconfigured";
  if (!secure && (protocol !== "http:" || !local)) return "unconfigured";
  return { database, ownerId, clientId, clientSecret, secret, origin, secure };
}

// Database-backed counters are shared across instances and require a migration.
export const rateLimit = {
  enabled: true,
  storage: "database",
  window: 60,
  max: 20,
  customRules: { "/sign-in/social": { window: 60, max: 5 } },
} as const;
