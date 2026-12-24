# Recall

[![GitHub release](https://img.shields.io/github/v/release/AbrtoSW/Recall)](https://github.com/AbrtoSW/Recall/releases)
[![Production](https://img.shields.io/badge/prod-recall--leetcode.vercel.app-black)](https://recall-leetcode.vercel.app)

A private, single-owner LeetCode tracker built with Next.js, TypeScript and Postgres. Search the NeetCode 150 or paste a LeetCode problem URL, save solution versions and rate each attempt. A saved solution marks the problem complete on Today and the roadmap. Rating still sets the FSRS review schedule. FSRS schedules reviews by New York calendar day, never earlier than tomorrow. Re-rating on the same New York day updates that day’s attempt instead of adding a duplicate.

Source: [github.com/AbrtoSW/Recall](https://github.com/AbrtoSW/Recall). Releases follow semver on the [Releases](https://github.com/AbrtoSW/Recall/releases) page.

## Practice for an interview

**Today** shows every active review due by the current New York day. Pick any row. The queue lists cards with more lapses first, then older due dates. The default target is one new problem. With five or more reviews due, **Reviews only today** pauses new suggestions until the next New York day. You can undo it or keep practicing through the roadmap at any time.

- **I know these** on the roadmap counts prior work immediately. Imports add no attempts, streak days or new-problem completions. Newly scheduled checks use separate dates, starting with Hards from day 7, Mediums from day 21 and Easies from day 45. Recall prefers lighter days and preserves existing schedules. Later intervals come from your actual ratings. Previously imported Easy ratings are left intact.
- **History** groups entries by New York date. Pick a version from the dropdown when a day has several entries. **Edit** updates the selected solution in place, keeping its date, solve time, pin and links to any attempts that share it. Choose **New** for a separate version. Deleting a rating also removes its code, notes and pin when no other rating uses that version. Unlinked versions can be deleted separately.
- **Full-code** starts with a blank draft. Mediums and full-code reviews warn at 25 minutes and mark the 30-minute target. The timer runs while you work in LeetCode and stops when you paste code, choose **Finish**, save or rate. You can adjust the minutes and seconds before saving or choose **Resume** after a partial paste. **Input solution** lets you add a time manually. Reloading or navigating away discards an unsaved timer. Saved times appear in History even before you rate.
- **Suspend / Mastered** takes an Easy card off the schedule until you resume it from the problem page. Its due date and history stay intact. A timed Good or Easy under 10 minutes offers this action automatically.
- **Cold Medium pass rate** appears after you tag a timed first attempt as unseen. Check the optimal-solve box if you solved it optimally without help. A passing attempt needs that confirmation, a rating above Again and a time under 30 minutes. The goal is 70%.

**Interview Sprint** follows your latest newly started core topic through the 59 core Mediums. Two consecutive topics with completed Mediums also move the suggestion forward. Finish the current topic’s Mediums, then continue forward. Earlier gaps come back before the eight classic Hards and the rest of the catalog. **Standard NeetCode 150** continues after your latest newly started roadmap problem and wraps around. Reviews and bulk imports do not reset the starting point.

Under **Roadmap → I know these → Paste solved problems**, paste one exact problem title, slug or LeetCode problem link per line. Review the matches, select them, then mark them as known. This records completion without importing code, submission dates or ratings.

Under **Study settings**, switch between these two orders. You can change the review-only threshold and FSRS retention from 80% to 85%. The default is 82%. With the current FSRS-7 model a first Good schedules 26 days out and a first Easy reaches the 180-day maximum. Check the preview dates when preparing for a near-term interview. Changing settings leaves existing due dates alone until you rate. Historical ratings keep their original retention for schedule reconstruction.

Solve on LeetCode, then choose **Input solution** (or **Open on LeetCode**, which opens the problem and the paste editor). C++23 examples stay on a separate tab until you want them. Each roadmap problem compares two C++23 implementations, targeting [LeetCode’s C++ standard](https://support.leetcode.com/hc/en-us/articles/360011833974-What-are-the-environments-for-the-programming-languages). Select a row to read or copy that version, or choose **Compare code** to see both together.

- **Interview pick** is the C++23 solution you should rehearse first. It is chosen for interview clarity and consensus (NeetCode Best, LeetCode editorial patterns, Blind/Grind-style answers, and classic algorithm patterns)—not exclusively NeetCode’s last approach. When NeetCode Best is already the right interview answer, the pick matches it; when another algorithm is clearer to teach in an interview, the pick may differ. Clarity and recall matter more than a measured acceptance rate.
- **Roadmap topic** (for example Sliding Window) is the NeetCode 150 curriculum section. It can differ from both the interview pick and the NeetCode **Best** label.
- **NeetCode Best** shows the optimal entry from the [NeetCode solution page](https://neetcode.io/solutions/two-sum) alongside Interview pick. A GitHub mirror link is kept for provenance under the [MIT license](public/neetcode-license.txt). Method names are aligned to LeetCode’s API when NeetCode.io uses its own problem names. Refresh the snapshot with `npm run sync:neetcode`. Complexity estimates describe the displayed code; space generally excludes the returned result and includes recursion.

References are read-only and separate from your own saved versions. New drafts default to C++. Custom problems outside the roadmap use your own solutions only.

## Tutor

**Ask tutor** reviews the selected submission inline, including older rated solutions. On Vercel, Recall uses offline analysis to describe the approach, highlight relevant code, and compare it with the interview reference. The score out of 10 estimates approach similarity. Recall does not execute your code.

### Send a selected LeetCode submission to Recall

After deploying the matching Recall importer, load the `extension` directory as an unpacked extension in Chrome or Edge. Sign in to Recall first. Expand one accepted LeetCode result on a problem URL, select from **Accepted** through the last line of code, then press **Alt+Shift+R** or right-click **Send to Recall**. Chrome lets you reassign the shortcut at `chrome://extensions/shortcuts`.

The extension reads the selection and problem slug on demand. It opens the production Solutions tab using a random transfer ID. Selected text stays in browser session storage until handed off or expired after five minutes. Check the date, language and complete code, including indentation. Fill in any missing fields, choose a rating, confirm and save. Only the confirmed fields go to Recall's configured database. Existing solutions and rated histories are protected from replacement. Only NeetCode 150 problems are supported.

Without the extension, use **Roadmap → Import LeetCode** and paste the problem URL and selected details. JSON imports accept an array with `slug`, `status`, `date`, `language` and `code` per entry. The most recent Accepted entry matching the URL wins.

### Same-tab Tutor approval simulation

The hosted Tutor stays offline pending OpenAI hosted plan access and verification that credit spending can be blocked. The Windows sign-in kit cannot provide a Vercel session.

For development tests only, set `RECALL_TUTOR_SIMULATION` to `approved`, `cancelled`, `expired` or `limited` in an isolated demo environment. Open a saved attempt or edit a draft, then choose **Ask tutor → Approve ChatGPT**. A page reload simulates leaving and returning in the same tab. All feedback in this test comes from the offline reviewer. Clear the variable after testing. The simulator is disabled in production, on Vercel and with a configured database.

Only a random correlation ID goes in the URL fragment. A single-use session storage record keeps the draft, selected attempt, elapsed time and scroll position in that tab. After ten minutes the draft can still be recovered but approval expires. A changed problem revision prevents automatic review. The return ID conveys no authorization. A future hosted callback must verify provider consent, the Recall owner session and included-only access on the server before any submission.

### Optional ChatGPT feedback on Windows

1. Run Recall locally with `npm run dev`. Open a solution and choose **Ask tutor → ChatGPT → Continue with ChatGPT**. Complete the browser sign-in and grant plan access. Recall uses OpenAI’s [local sign-in kit](https://developers.openai.com/siwc/token-sharing-open-source) and Windows DPAPI to protect credentials under your Windows account, outside the project.
2. In [ChatGPT Usage](https://chatgpt.com/settings/usage), turn off credit use for apps or set Recall’s app limit below 100%. [OpenAI controls credit use](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites). Recall cannot read this setting. Confirm it in the tutor before requesting feedback.
3. Select **Review with ChatGPT**. Recall uses GPT-6 Luna automatically. If Luna is unavailable, use the offline tutor. Recall never switches to a higher-priced model. The review shares the problem slug, language and current code with OpenAI. Your notes, reference solutions, dates and ratings stay local. Feedback appears in the panel and isn't saved to History. Use **Disconnect** to sign out.

The tutor never uses a Platform API key or switches to paid API billing. When OpenAI reports an exhausted sharing allowance, the local process stops requesting reviews for the rest of the New York day and displays offline feedback. Hosted Recall works independently of the Windows app.

**Copy for ChatGPT** places a review prompt with the submission, notes and references on your clipboard. You choose whether to paste and send it in ChatGPT. Nothing is submitted automatically.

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

Run `npm run migrate` with `DATABASE_URL` available in a trusted environment before using the app. It runs `tsx scripts/auth-migrate.ts && tsx src/db/migrate.ts` to create the Better Auth tables first, then the tracker tables. Alternatively, set this Vercel **Build Command** to migrate only on production builds:

```sh
if [ "$VERCEL_ENV" = production ]; then npm run migrate || exit 1; fi; npm run build
```

Redeploy after configuration. Verify that signed-out visitors cannot view the tracker or download `/api/export`, then sign in with the owner’s GitHub account. Recall checks the numeric ID at sign-in and on private requests. Preview deployments and incomplete configurations stay locked.

## Download a backup

Open the account menu and choose **Export JSON**. Version 2 includes study settings, problem status, schedules, attempts with timing and mode when recorded, solution versions and pinned solution IDs. Store it privately because it contains your code and notes.

Use `problems[].due` for the current next review date (New York calendar day). `attempts[].revlog.dueAt` records the FSRS schedule **before** that rating. The original attempt timestamp is `created_at`; FSRS uses a normalized timestamp for the study day.
