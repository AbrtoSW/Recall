# Recall

A private, single-owner LeetCode tracker built with Next.js, TypeScript and Postgres. Search the NeetCode 150 or paste a LeetCode problem URL, save solution versions and rate each attempt. FSRS schedules reviews by New York calendar day, never earlier than tomorrow.

## Run locally

Use Node.js 24.x and npm. Leave `DATABASE_URL` and Vercel environment variables unset.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Local development automatically creates an isolated PGlite database in `.demo/`, applies migrations and seeds sample reviews. Changes persist across restarts. The demo has no sign-in, so keep it local and use sample data only. It never runs on Vercel or in a production build.

Run the checks from the project root:

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

## Deploy privately

Use **Vercel Hobby and Neon Free only**. Stop if either dashboard requires a paid plan or upgrade.

1. In the Vercel dashboard, import the project under a Hobby account. Use the Next.js preset, Node.js 24.x and the included production `*.vercel.app` domain. An initial deployment without credentials shows a locked workspace.
2. In Vercel Marketplace, connect a Neon Free Postgres database in the same region as the app’s functions. Scope the connection to **Production only**. Do not connect Preview or Development to the production database or a branch containing its data.
3. In GitHub **Settings → Developer settings → OAuth Apps**, register an app. Set the homepage to the production HTTPS origin and the authorization callback to `https://<production-domain>/api/auth/callback/github`.
4. In Vercel **Settings → Environment Variables**, set the following for **Production only**. Enter secrets directly in secure settings. Never put them in chat, source control or `NEXT_PUBLIC_*` variables.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Neon Postgres connection string supplied by the integration |
| `BETTER_AUTH_URL` | Production HTTPS origin, without a path |
| `BETTER_AUTH_SECRET` | A random secret generated locally with `openssl rand -base64 32` |
| `GITHUB_CLIENT_ID` | GitHub OAuth app client ID |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth app client secret |
| `GITHUB_OWNER_ID` | The owner’s numeric `id` from `https://api.github.com/users/<username>`, not the username or `node_id` |

Run `npm run migrate` with `DATABASE_URL` available in a trusted environment before using the app. It runs `tsx scripts/auth-migrate.ts && tsx src/db/migrate.ts` to create the Better Auth tables first, then the tracker tables. Alternatively, set this Vercel **Build Command** to migrate only on production builds:

```sh
if [ "$VERCEL_ENV" = production ]; then npm run migrate || exit 1; fi; npm run build
```

Redeploy after configuration. Verify that signed-out visitors cannot view the tracker or download `/api/export`, then sign in with the owner’s GitHub account. Recall checks the numeric ID at sign-in and on private requests. Preview deployments and incomplete configurations stay locked.

## Download a backup

Open the account menu and choose **Export JSON**. The download includes problems, schedules, attempts, solution versions and pinned solution IDs. Store it privately: it contains your code and notes.

Use `problems[].due` for the current next review date (New York calendar day). `attempts[].revlog.dueAt` records the FSRS schedule **before** that rating. The original attempt timestamp is `created_at`; FSRS uses a normalized timestamp for the study day.
