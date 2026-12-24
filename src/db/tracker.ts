import { catalog } from "../lib/catalog";
import type { SubmissionImport } from "../lib/submission";
import {
  dayKey, rebuildCard, schedule, studyDate, type StoredCard,
} from "../lib/scheduler";
import type { Dashboard, Detail, Grade, Problem, SettingsChange, Solution, StudySettings, Summary, Update } from "../lib/types";
import type { Client } from "./connection";

export class ConflictError extends Error {
  constructor() {
    super("This problem has changed. Refresh before saving again.");
  }
}

type SummaryRow = Omit<Summary, "firstAttempt" | "lastAttempt" | "firstSavedAt"> & {
  firstAttempt: Date | null;
  lastAttempt: Date | null;
  firstSavedAt: Date | null;
};
type State = { card: StoredCard | null; revision: number; imported: boolean };
type PastRating = { grade: Grade; createdAt: Date; retention: number };

function replayEntry({ grade, createdAt, retention }: PastRating) {
  return { grade, day: dayKey(createdAt), retention };
}

async function readSettings(tx: Client) {
  const { rows } = await tx.query<StudySettings & { reviewOnlyDay: string | null }>(
    `SELECT desired_retention AS "desiredRetention", review_only_threshold AS "reviewOnlyThreshold",
            curriculum, review_only_day::text AS "reviewOnlyDay" FROM tracker_settings`,
  );
  return rows[0];
}

export async function saveSettings(tx: Client, change: SettingsChange, now = new Date()) {
  if ("reviewOnly" in change) {
    if (change.today !== dayKey(now)) throw new ConflictError();
    await tx.query("UPDATE tracker_settings SET review_only_day = $1", [change.reviewOnly ? change.today : null]);
  } else {
    await tx.query(
      "UPDATE tracker_settings SET desired_retention = $1, review_only_threshold = $2, curriculum = $3",
      [change.desiredRetention, change.reviewOnlyThreshold, change.curriculum],
    );
  }
}

const summaryFields = `
  p.slug, p.title, p.topic, p.difficulty, COALESCE(p.due, p.known_due)::text AS due,
  (p.known_due IS NOT NULL) AS imported,
  p.status, COALESCE((p.card->>'lapses')::integer, 0) AS lapses,
  (SELECT mode FROM tracker_attempts WHERE slug = p.slug ORDER BY revision DESC LIMIT 1) AS "lastMode",
  b.solution_id AS "bestId", a.attempts, a.first_attempt AS "firstAttempt", a.last_attempt AS "lastAttempt",
  (p.known_due IS NOT NULL OR COALESCE(a.solved, FALSE) OR EXISTS (
    SELECT 1 FROM tracker_solutions s WHERE s.slug = p.slug
  )) AS solved,
  (SELECT count(*)::integer FROM tracker_solutions WHERE slug = p.slug) AS versions,
  (SELECT min(created_at) FROM tracker_solutions WHERE slug = p.slug) AS "firstSavedAt"`;

const summaryTables = `
  FROM tracker_problems p
  LEFT JOIN tracker_best b ON b.slug = p.slug
  CROSS JOIN LATERAL (
    SELECT count(*)::integer AS attempts, min(created_at) AS first_attempt, max(created_at) AS last_attempt,
           bool_or(grade > 1) AS solved
    FROM tracker_attempts WHERE slug = p.slug
  ) a`;

function summary(row: SummaryRow): Summary {
  return {
    ...row,
    firstAttempt: row.firstAttempt?.toISOString() ?? null,
    lastAttempt: row.lastAttempt?.toISOString() ?? null,
    firstSavedAt: row.firstSavedAt?.toISOString() ?? null,
  };
}

/** Keep one attempt per New York calendar day (latest revision). Rebuild FSRS after deletes. */
export async function dedupeSameDayAttempts(tx: Client, slug?: string) {
  const affected = slug
    ? await tx.query<{ slug: string }>(
        `WITH d AS (
           DELETE FROM tracker_attempts AS a
           USING tracker_attempts AS b
           WHERE a.slug = $1 AND b.slug = $1
             AND (a.created_at AT TIME ZONE 'America/New_York')::date
               = (b.created_at AT TIME ZONE 'America/New_York')::date
             AND a.revision < b.revision
           RETURNING a.slug
         )
         SELECT DISTINCT slug FROM d`, [slug],
      )
    : await tx.query<{ slug: string }>(
        `WITH d AS (
           DELETE FROM tracker_attempts AS a
           USING tracker_attempts AS b
           WHERE a.slug = b.slug
             AND (a.created_at AT TIME ZONE 'America/New_York')::date
               = (b.created_at AT TIME ZONE 'America/New_York')::date
             AND a.revision < b.revision
           RETURNING a.slug
         )
         SELECT DISTINCT slug FROM d`,
      );
  for (const { slug: target } of affected.rows) {
    await rebuildProblemCard(tx, target);
  }
  return affected.rows.map((row) => row.slug);
}

async function rebuildProblemCard(tx: Client, slug: string) {
  const attempts = await tx.query<PastRating>(
    `SELECT created_at AS "createdAt", grade, retention FROM tracker_attempts
     WHERE slug = $1 ORDER BY revision ASC`, [slug],
  );
  const card = await rebuildCard(attempts.rows.map(replayEntry));
  if (!card) {
    await tx.query("UPDATE tracker_problems SET card = NULL, due = NULL WHERE slug = $1", [slug]);
    return;
  }
  await tx.query("UPDATE tracker_problems SET card = $2, due = $3 WHERE slug = $1",
    [slug, JSON.stringify(card), dayKey(new Date(card.dueAt))]);
}

export async function readDashboard(tx: Client, now = new Date()): Promise<Dashboard> {
  const { reviewOnlyDay, ...settings } = await readSettings(tx);
  const cold = await tx.query<Dashboard["coldMediums"]>(
    `SELECT count(*)::integer AS total,
            (count(*) FILTER (WHERE optimal AND grade > 1 AND duration_seconds < 1800))::integer AS passed
     FROM tracker_attempts JOIN tracker_problems USING (slug)
     WHERE difficulty = 'Medium' AND is_unseen AND mode = 'full_code'`,
  );
  const problems = await tx.query<SummaryRow>(
    `SELECT ${summaryFields} ${summaryTables} ORDER BY COALESCE(p.due, p.known_due), a.last_attempt, p.slug`,
  );
  const counts = await tx.query<{ day: string; count: number }>(
    `SELECT (created_at AT TIME ZONE 'America/New_York')::date::text AS day,
            count(*)::integer AS count FROM tracker_attempts GROUP BY 1`,
  );
  return {
    today: dayKey(now),
    settings, reviewOnly: reviewOnlyDay === dayKey(now), coldMediums: cold.rows[0],
    activity: Object.fromEntries(counts.rows.map(({ day, count }) => [day, count])),
    problems: problems.rows.map(summary),
  };
}

export async function readDetail(tx: Client, problem: Problem, now = new Date()): Promise<Detail> {
  const { desiredRetention } = await readSettings(tx);
  const args = [problem.slug];
  const { rows: [row] } = await tx.query<SummaryRow & State>(
    `SELECT ${summaryFields}, p.card, p.revision ${summaryTables} WHERE p.slug = $1`, args,
  );
  if (!row) {
    return {
      ...problem, solved: false, due: null, lastAttempt: null, firstSavedAt: null, bestId: null,
      versions: 0, attempts: 0, history: [], solutions: [], revision: 0,
      status: "active", lapses: 0, lastMode: null, imported: false,
      previews: (await schedule(null, dayKey(now), desiredRetention)).previews(),
    };
  }

  const attempts = await tx.query<PastRating & Omit<Detail["history"][number], "createdAt">>(
    `SELECT revision, created_at AS "createdAt", grade, solution_id AS "solutionId",
            mode, duration_seconds AS "durationSeconds", retention
     FROM tracker_attempts WHERE slug = $1 ORDER BY revision DESC`, args,
  );
  const solutions = await tx.query<Omit<Solution, "createdAt"> & { createdAt: Date }>(
    `SELECT id, created_at AS "createdAt", code, language, notes, duration_seconds AS "durationSeconds"
     FROM tracker_solutions WHERE slug = $1 ORDER BY revision DESC`, args,
  );
  const { card, revision, ...fields } = row;
  const today = dayKey(now);
  // Previews for Change rating must ignore today's attempt so Easy/Hard aren't
  // scheduled from an already-applied same-day card.
  const prior = attempts.rows
    .filter((item) => dayKey(item.createdAt) !== today)
    .reverse()
    .map(replayEntry);
  const previewCard = attempts.rows.some((item) => dayKey(item.createdAt) === today)
    ? await rebuildCard(prior)
    : card;
  return {
    ...summary(fields), revision, previews: (await schedule(previewCard, today, desiredRetention)).previews(),
    history: attempts.rows.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() })),
    solutions: solutions.rows.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() })),
  };
}

// The revision claim is the first write and locks this problem until commit.
// Concurrent first ratings race on the slug PK; later ones on the prior revision.
export async function save(tx: Client, problem: Problem, change: Update, now = new Date(), retention?: number) {
  const { slug, title, topic, difficulty } = problem;
  const { revision, grade, solution, bestId, deleteAttemptRevision } = change;
  const result = revision === 0
    ? await tx.query<State>(
        `INSERT INTO tracker_problems (slug, title, topic, difficulty, revision)
         VALUES ($1, $2, $3, $4, 1) ON CONFLICT (slug) DO NOTHING RETURNING revision, card, false AS imported`,
        [slug, title, topic, difficulty],
      )
    : await tx.query<State>(
        `UPDATE tracker_problems SET revision = revision + 1
         WHERE slug = $1 AND revision = $2 RETURNING revision, card, (known_due IS NOT NULL) AS imported`, [slug, revision],
      );
  const state = result.rows[0];
  if (!state) throw new ConflictError();

  if (change.status) {
    await tx.query("UPDATE tracker_problems SET status = $2 WHERE slug = $1", [slug, change.status]);
    return;
  }

  if (deleteAttemptRevision !== undefined || change.deleteSolutionId) {
    let id = change.deleteSolutionId;
    if (deleteAttemptRevision !== undefined) {
      const deleted = await tx.query<{ solution_id: string | null }>(
        `DELETE FROM tracker_attempts WHERE slug = $1 AND revision = $2 RETURNING solution_id`,
        [slug, deleteAttemptRevision],
      );
      if (!deleted.rows.length) throw new ConflictError();
      id = deleted.rows[0].solution_id ?? undefined;
      await rebuildProblemCard(tx, slug);
    }
    if (id) {
      const args = [slug, id];
      const shared = await tx.query("SELECT 1 FROM tracker_attempts WHERE slug = $1 AND solution_id = $2 LIMIT 1", args);
      if (shared.rows.length) {
        if (change.deleteSolutionId) throw new ConflictError();
        return;
      }
      await tx.query("DELETE FROM tracker_best WHERE slug = $1 AND solution_id = $2", args);
      const removed = await tx.query("DELETE FROM tracker_solutions WHERE slug = $1 AND id = $2 RETURNING id", args);
      if (!removed.rows.length) throw new ConflictError();
    }
    return;
  }

  let solutionId = null;
  if (change.editSolutionId) {
    if (!solution) throw new ConflictError();
    const { rows } = await tx.query<{ id: string }>(
      `UPDATE tracker_solutions SET code = $3, language = $4, notes = $5
       WHERE slug = $1 AND id = $2 RETURNING id`,
      [slug, change.editSolutionId, solution.code, solution.language, solution.notes],
    );
    if (!rows.length) throw new ConflictError();
    solutionId = rows[0].id;
  } else if (solution) {
    const { rows } = await tx.query<{ id: string }>(
      `INSERT INTO tracker_solutions (slug, revision, created_at, code, language, notes, duration_seconds)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [slug, state.revision, now, solution.code, solution.language, solution.notes, change.durationSeconds ?? null],
    );
    solutionId = rows[0].id;
  } else if (grade !== undefined && change.solutionId !== undefined) {
    const { rows } = await tx.query<{ id: string }>(
      "SELECT id FROM tracker_solutions WHERE slug = $1 AND id::text = lower($2)",
      [slug, change.solutionId],
    );
    if (!rows.length) throw new ConflictError();
    solutionId = rows[0].id;
  }

  let nextDue;
  if (grade !== undefined) {
    const today = dayKey(now);
    const existing = await tx.query<PastRating & { revision: number }>(
      `SELECT revision, created_at AS "createdAt", grade, retention FROM tracker_attempts
       WHERE slug = $1 ORDER BY revision ASC`, [slug],
    );
    const sameDay = existing.rows.filter((item) => dayKey(item.createdAt) === today);
    const prior = existing.rows
      .filter((item) => dayKey(item.createdAt) !== today)
      .map(replayEntry);
    if (change.isUnseen && (state.imported || existing.rows.length || difficulty !== "Medium" || change.mode !== "full_code")) {
      throw new ConflictError();
    }
    const base = sameDay.length ? await rebuildCard(prior) : state.card;
    retention ??= (await readSettings(tx)).desiredRetention;
    const { card, revlog, due } = (await schedule(base, today, retention)).rate(grade);
    nextDue = due;
    if (sameDay.length) {
      const keep = sameDay[sameDay.length - 1];
      const drop = sameDay.slice(0, -1).map((item) => item.revision);
      if (drop.length) {
        await tx.query(
          "DELETE FROM tracker_attempts WHERE slug = $1 AND revision = ANY($2::int[])",
          [slug, drop],
        );
      }
      // Changing a grade alone keeps the original timer, mode and solution.
      await tx.query(
        `UPDATE tracker_attempts SET created_at = $3, grade = $4, revlog = $5, retention = $6,
           solution_id = COALESCE($7, solution_id), mode = COALESCE($8, mode),
           duration_seconds = COALESCE($9, duration_seconds)
         WHERE slug = $1 AND revision = $2`,
        [slug, keep.revision, now, grade, JSON.stringify(revlog), retention,
          solutionId, change.mode ?? null, change.durationSeconds ?? null],
      );
    } else {
      await tx.query(
        `INSERT INTO tracker_attempts (slug, revision, created_at, grade, solution_id, revlog,
           retention, mode, duration_seconds, is_unseen, optimal)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [slug, state.revision, now, grade, solutionId, JSON.stringify(revlog), retention,
          change.mode ?? null, change.durationSeconds ?? null, !!change.isUnseen, !!change.optimal],
      );
    }
    await tx.query("UPDATE tracker_problems SET card = $2, due = $3 WHERE slug = $1",
      [slug, JSON.stringify(card), due]);
  }

  if (bestId === null) {
    await tx.query("DELETE FROM tracker_best WHERE slug = $1", [slug]);
  } else if (bestId !== undefined) {
    const { rows } = await tx.query(
      `INSERT INTO tracker_best (slug, solution_id)
       SELECT slug, id FROM tracker_solutions WHERE slug = $1 AND id = $2
       ON CONFLICT (slug) DO UPDATE SET solution_id = excluded.solution_id RETURNING slug`,
      [slug, bestId],
    );
    if (!rows.length) throw new ConflictError();
  }
  return nextDue;
}

// Onboarding is a declaration, not a recalled answer. FSRS starts at the
// first real rating. Reserve one import per day, preferring lightly loaded days.
const firstCheck = { Hard: 7, Medium: 21, Easy: 45 };

export async function markKnown(tx: Client, problems: Problem[], now = new Date()) {
  const today = dayKey(now);
  // Serialize separate imports so simultaneous selections see each other's dates.
  await tx.query("SELECT singleton FROM tracker_settings FOR UPDATE");
  const { rows } = await tx.query<SummaryRow>(
    `SELECT ${summaryFields} ${summaryTables}`,
  );
  const existing = new Map(rows.map(row => [row.slug, row]));
  const occupied = new Set<string>();
  const load = new Map<string, number>();
  for (const p of rows) {
    if (!p.due || p.status !== "active") continue;
    if (p.imported) occupied.add(p.due);
    load.set(p.due, (load.get(p.due) ?? 0) + 1);
  }

  const selection = new Set(problems.map(p => p.slug));
  const sorted = catalog.filter(p => selection.has(p.slug))
    .sort((a, b) => firstCheck[a.difficulty] - firstCheck[b.difficulty]);
  const skipped: string[] = [];
  const imports: (Problem & { date: string })[] = [];
  let offset = 0;
  for (const problem of sorted) {
    const current = existing.get(problem.slug);
    if (current?.solved || (current && current.status !== "active")) {
      skipped.push(problem.slug);
      continue;
    }
    // Keep a previously failed problem on its existing schedule.
    if (current?.due) {
      imports.push({ ...problem, date: current.due });
      continue;
    }
    offset = Math.max(offset, firstCheck[problem.difficulty]);
    const dateAt = (n: number) => dayKey(studyDate(today, n));
    while (occupied.has(dateAt(offset))) offset++;
    // Prefer an empty day within the next week over stacking with existing reviews.
    let best = offset;
    for (let i = offset + 1; i < offset + 7 && load.has(dateAt(best)); i++) {
      if (!occupied.has(dateAt(i)) && (load.get(dateAt(i)) ?? 0) < load.get(dateAt(best))!) best = i;
    }
    imports.push({ ...problem, date: dateAt(best) });
    offset = best + 1;
  }
  if (!imports.length) return { marked: [], skipped };

  const result = await tx.query<{ slug: string }>(
    `INSERT INTO tracker_problems (slug, title, topic, difficulty, revision, known_due)
     SELECT slug, title, topic, difficulty, 1, date FROM jsonb_to_recordset($1::jsonb)
       AS batch(slug text, title text, topic text, difficulty text, date date)
     ON CONFLICT (slug) DO UPDATE SET known_due = excluded.known_due, revision = tracker_problems.revision + 1
     WHERE tracker_problems.status = 'active' AND tracker_problems.known_due IS NULL
       AND NOT EXISTS (SELECT 1 FROM tracker_solutions s WHERE s.slug = tracker_problems.slug)
       AND NOT EXISTS (SELECT 1 FROM tracker_attempts a WHERE a.slug = tracker_problems.slug AND grade > 1)
     RETURNING slug`, [JSON.stringify(imports)],
  );
  const marked = result.rows.map(row => row.slug);
  for (const { slug } of imports) if (!marked.includes(slug)) skipped.push(slug);
  return { marked, skipped };
}

// Only backfill an empty history. Never replay an older grade on top of a newer card.
export async function importAccepted(tx: Client, problem: Problem, entry: SubmissionImport, now = new Date()) {
  if (entry.slug !== problem.slug || entry.date > dayKey(now)) throw new ConflictError();
  await markKnown(tx, [problem], now);
  const current = await readDetail(tx, problem, now);
  if (!current.imported || current.status !== "active" || current.attempts || current.versions) throw new ConflictError();
  const stamp = entry.date === dayKey(now) ? now : studyDate(entry.date);
  const due = await save(tx, problem, {
    revision: current.revision, grade: entry.grade,
    solution: { code: entry.code, language: entry.language, notes: "" },
  }, stamp);
  // Historical grades can already be overdue. Keep their first check staggered.
  if (due && due <= dayKey(now)) {
    await tx.query("UPDATE tracker_problems SET due = known_due WHERE slug = $1 AND known_due > $2", [problem.slug, dayKey(now)]);
  }
}

export async function exportData(tx: Client) {
  return {
    version: 2,
    settings: await readSettings(tx),
    problems: (await tx.query(
      `SELECT p.slug, title, topic, difficulty, revision, status, card,
              COALESCE(due, known_due)::text AS due, known_due::text, b.solution_id AS "bestId"
       FROM tracker_problems p LEFT JOIN tracker_best b USING (slug) ORDER BY p.slug`,
    )).rows,
    attempts: (await tx.query("SELECT * FROM tracker_attempts ORDER BY slug, revision")).rows,
    solutions: (await tx.query("SELECT * FROM tracker_solutions ORDER BY slug, revision")).rows,
  };
}
