# Recall

[![GitHub release](https://img.shields.io/github/v/release/AbrtoSW/Recall)](https://github.com/AbrtoSW/Recall/releases)
[![Production](https://img.shields.io/badge/prod-recall--leetcode.vercel.app-black)](https://recall-leetcode.vercel.app)

A private, single-owner LeetCode tracker built with Next.js, TypeScript and Postgres. Search the NeetCode 150 or paste a LeetCode problem URL, save solution versions and rate each attempt. A saved solution or a recorded rating marks the problem complete on Today and the roadmap. Rating still sets the FSRS review schedule. FSRS schedules reviews by New York calendar day, never earlier than tomorrow. Re-rating on the same New York day updates that day’s attempt instead of adding a duplicate.

Source: [github.com/AbrtoSW/Recall](https://github.com/AbrtoSW/Recall). Releases follow semver on the [Releases](https://github.com/AbrtoSW/Recall/releases) page.

## Practice for an interview

Solve on LeetCode, then choose **Input solution** (or **Open on LeetCode**, which opens the problem and the paste editor). C++23 examples stay on a separate tab until you want them. Each roadmap problem compares two C++23 implementations, targeting [LeetCode’s C++ standard](https://support.leetcode.com/hc/en-us/articles/360011833974-What-are-the-environments-for-the-programming-languages). Select a row to read or copy that version, or choose **Compare code** to see both together.

- **Interview pick** is the C++23 solution you should rehearse first. It is chosen for interview clarity and consensus (NeetCode Best, LeetCode editorial patterns, Blind/Grind-style answers, and classic algorithm patterns)—not exclusively NeetCode’s last approach. When NeetCode Best is already the right interview answer, the pick matches it; when another algorithm is clearer to teach in an interview, the pick may differ. Clarity and recall matter more than a measured acceptance rate.
- **Roadmap topic** (for example Sliding Window) is the NeetCode 150 curriculum section. It can differ from both the interview pick and the NeetCode **Best** label.
- **NeetCode 150** lists every approach from each [neetcode.io solution page](https://neetcode.io/solutions/two-sum) (Brute Force, Sliding Window, DP, …), tags the **approach pattern**, and marks the site’s last/optimal approach as **Best** for comparison. A GitHub mirror link is kept for provenance under the [MIT license](public/neetcode-license.txt). Method names are aligned to LeetCode’s API when NeetCode.io uses its own problem names. Refresh the snapshot with `npm run sync:neetcode`. Complexity estimates describe the displayed code; space generally excludes the returned result and includes recursion.

References are read-only and separate from your own saved versions. New drafts default to C++. Custom problems outside the roadmap use your own solutions only.

## Tutor

On a problem page, **Ask tutor** sits beside My solution. Clicking it slides in the AI review next to your paste editor. Live reviews use Vercel AI Gateway with the free `$0` model `nvidia/nemotron-3.5-lightning-free` (structured output via the AI SDK). On Vercel, OIDC authenticates automatically; locally you can set `AI_GATEWAY_API_KEY`. Without credentials, Ask tutor still works with an offline comparative review against the same bundled references. Set `AI_TUTOR_MOCK=1` to force that offline path. The tutor rates the attempt, comments on notes, and compares against the interview pick and NeetCode adaptation. It stays quiet when little improvement is needed, and never writes replacement code.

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

With a C++23-capable `g++` and libstdc++ installed, `npm test` compiles both examples for every problem and runs the same smoke case against each pair. These cases don't replace the LeetCode judge. Without `g++` the compiler test is skipped. The app never compiles or runs user code.

## Release and deploy

Each production ship cuts a GitHub Release, then deploys:

```sh
npm run release:deploy          # bump minor, tag, GitHub Release, Vercel --prod
npm run release:deploy -- --patch
```

Historical tags `v0.1.0`–`v0.13.0` were backfilled with `npm run release:backfill`. See [CHANGELOG.md](CHANGELOG.md).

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
| `AI_GATEWAY_API_KEY` | Optional locally for the live free AI Gateway tutor; production uses Vercel OIDC. Offline comparative review runs without it. |

Run `npm run migrate` with `DATABASE_URL` available in a trusted environment before using the app. It runs `tsx scripts/auth-migrate.ts && tsx src/db/migrate.ts` to create the Better Auth tables first, then the tracker tables. Alternatively, set this Vercel **Build Command** to migrate only on production builds:

```sh
if [ "$VERCEL_ENV" = production ]; then npm run migrate || exit 1; fi; npm run build
```

Redeploy after configuration. Verify that signed-out visitors cannot view the tracker or download `/api/export`, then sign in with the owner’s GitHub account. Recall checks the numeric ID at sign-in and on private requests. Preview deployments and incomplete configurations stay locked.

## Download a backup

Open the account menu and choose **Export JSON**. The download includes problems, schedules, attempts, solution versions and pinned solution IDs. Store it privately: it contains your code and notes.

Use `problems[].due` for the current next review date (New York calendar day). `attempts[].revlog.dueAt` records the FSRS schedule **before** that rating. The original attempt timestamp is `created_at`; FSRS uses a normalized timestamp for the study day.
