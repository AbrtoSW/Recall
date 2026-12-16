import { catalog } from "../lib/catalog";
import {
  dayKey, MAX_INTERVAL_DAYS, rebuildCard, schedule, studyDate, type StoredCard,
} from "../lib/scheduler";
import type { Dashboard, Detail, Grade, Problem, Solution, Summary, Update } from "../lib/types";
import type { Client } from "./connection";

export class ConflictError extends Error {
  constructor() {
    super("This problem has changed. Refresh before saving again.");
  }
}

type SummaryRow = Omit<Summary, "lastAttempt" | "firstSavedAt"> & {
  lastAttempt: Date | null;
  firstSavedAt: Date | null;
};
type State = { card: StoredCard | null; revision: number };

const summaryFields = `
  p.slug, p.title, p.topic, p.difficulty, p.due::text AS due,
  b.solution_id AS "bestId", a.attempts, a.last_attempt AS "lastAttempt",
  (COALESCE(a.solved, FALSE) OR EXISTS (
    SELECT 1 FROM tracker_solutions s WHERE s.slug = p.slug
  )) AS solved,
  (SELECT count(*)::integer FROM tracker_solutions WHERE slug = p.slug) AS versions,
  (SELECT min(created_at) FROM tracker_solutions WHERE slug = p.slug) AS "firstSavedAt"`;

const summaryTables = `
  FROM tracker_problems p
  LEFT JOIN tracker_best b ON b.slug = p.slug
  CROSS JOIN LATERAL (
    SELECT count(*)::integer AS attempts, max(created_at) AS last_attempt,
           bool_or(grade > 1) AS solved
    FROM tracker_attempts WHERE slug = p.slug
  ) a`;

function summary(row: SummaryRow): Summary {
  return {
    ...row,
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
  const attempts = await tx.query<{ createdAt: Date; grade: Grade }>(
    `SELECT created_at AS "createdAt", grade FROM tracker_attempts
     WHERE slug = $1 ORDER BY revision ASC`, [slug],
  );
  if (!attempts.rows.length) {
    await tx.query("UPDATE tracker_problems SET card = NULL, due = NULL WHERE slug = $1", [slug]);
    return;
  }
  const card = await rebuildCard(
    attempts.rows.map((item) => ({ grade: item.grade, day: dayKey(item.createdAt) })),
  );
  if (!card) {
    await tx.query("UPDATE tracker_problems SET card = NULL, due = NULL WHERE slug = $1", [slug]);
    return;
  }
  await tx.query("UPDATE tracker_problems SET card = $2, due = $3 WHERE slug = $1",
    [slug, JSON.stringify(card), dayKey(new Date(card.dueAt))]);
}

export async function readDashboard(tx: Client, now = new Date()): Promise<Dashboard> {
  const problems = await tx.query<SummaryRow>(
    `SELECT ${summaryFields} ${summaryTables} ORDER BY p.due, a.last_attempt, p.slug`,
  );
  const counts = await tx.query<{ day: string; count: number }>(
    `SELECT (created_at AT TIME ZONE 'America/New_York')::date::text AS day,
            count(*)::integer AS count FROM tracker_attempts GROUP BY 1`,
  );
  return {
    today: dayKey(now),
    activity: Object.fromEntries(counts.rows.map(({ day, count }) => [day, count])),
    problems: problems.rows.map(summary),
  };
}

export async function readDetail(tx: Client, problem: Problem, now = new Date()): Promise<Detail> {
  const args = [problem.slug];
  const { rows: [row] } = await tx.query<SummaryRow & State>(
    `SELECT ${summaryFields}, p.card, p.revision ${summaryTables} WHERE p.slug = $1`, args,
  );
  if (!row) {
    return {
      ...problem, solved: false, due: null, lastAttempt: null, firstSavedAt: null, bestId: null,
      versions: 0, attempts: 0, history: [], solutions: [], revision: 0,
      previews: (await schedule(null, dayKey(now))).previews(),
    };
  }

  const attempts = await tx.query<{
    revision: number; createdAt: Date; grade: Grade; solutionId: string | null;
  }>(
    `SELECT revision, created_at AS "createdAt", grade, solution_id AS "solutionId"
     FROM tracker_attempts WHERE slug = $1 ORDER BY revision DESC`, args,
  );
  const solutions = await tx.query<Omit<Solution, "createdAt"> & { createdAt: Date }>(
    `SELECT id, created_at AS "createdAt", code, language, notes
     FROM tracker_solutions WHERE slug = $1 ORDER BY revision DESC`, args,
  );
  const { card, revision, ...fields } = row;
  const today = dayKey(now);
  // Previews for Change rating must ignore today's attempt so Easy/Hard aren't
  // scheduled from an already-applied same-day card.
  const prior = attempts.rows
    .filter((item) => dayKey(item.createdAt) !== today)
    .reverse()
    .map((item) => ({ grade: item.grade, day: dayKey(item.createdAt) }));
  const previewCard = attempts.rows.some((item) => dayKey(item.createdAt) === today)
    ? await rebuildCard(prior)
    : card;
  return {
    ...summary(fields), revision, previews: (await schedule(previewCard, today)).previews(),
    history: attempts.rows.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() })),
    solutions: solutions.rows.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() })),
  };
}

// The revision claim is the first write and locks this problem until commit.
// Concurrent first ratings race on the slug PK; later ones on the prior revision.
export async function save(tx: Client, problem: Problem, change: Update, now = new Date()) {
  const { slug, title, topic, difficulty } = problem;
  const { revision, grade, solution, bestId, deleteAttemptRevision } = change;
  const result = revision === 0
    ? await tx.query<State>(
        `INSERT INTO tracker_problems (slug, title, topic, difficulty, revision)
         VALUES ($1, $2, $3, $4, 1) ON CONFLICT (slug) DO NOTHING RETURNING revision, card`,
        [slug, title, topic, difficulty],
      )
    : await tx.query<State>(
        `UPDATE tracker_problems SET revision = revision + 1
         WHERE slug = $1 AND revision = $2 RETURNING revision, card`, [slug, revision],
      );
  const state = result.rows[0];
  if (!state) throw new ConflictError();

  if (deleteAttemptRevision !== undefined) {
    const deleted = await tx.query(
      `DELETE FROM tracker_attempts WHERE slug = $1 AND revision = $2 RETURNING revision`,
      [slug, deleteAttemptRevision],
    );
    if (!deleted.rows.length) throw new ConflictError();
    await rebuildProblemCard(tx, slug);
    return;
  }

  let solutionId = null;
  if (solution) {
    const { rows } = await tx.query<{ id: string }>(
      `INSERT INTO tracker_solutions (slug, revision, created_at, code, language, notes)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [slug, state.revision, now, solution.code, solution.language, solution.notes],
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
    const existing = await tx.query<{ revision: number; createdAt: Date; grade: Grade }>(
      `SELECT revision, created_at AS "createdAt", grade FROM tracker_attempts
       WHERE slug = $1 ORDER BY revision ASC`, [slug],
    );
    const sameDay = existing.rows.filter((item) => dayKey(item.createdAt) === today);
    const prior = existing.rows
      .filter((item) => dayKey(item.createdAt) !== today)
      .map((item) => ({ grade: item.grade, day: dayKey(item.createdAt) }));
    const base = sameDay.length ? await rebuildCard(prior) : state.card;
    const { card, revlog, due } = (await schedule(base, today)).rate(grade);
    nextDue = due;
    const touchSolution = !!(solution || change.solutionId !== undefined);
    if (sameDay.length) {
      const keep = sameDay[sameDay.length - 1];
      const drop = sameDay.slice(0, -1).map((item) => item.revision);
      if (drop.length) {
        await tx.query(
          "DELETE FROM tracker_attempts WHERE slug = $1 AND revision = ANY($2::int[])",
          [slug, drop],
        );
      }
      if (touchSolution) {
        await tx.query(
          `UPDATE tracker_attempts
           SET created_at = $3, grade = $4, solution_id = $5, revlog = $6
           WHERE slug = $1 AND revision = $2`,
          [slug, keep.revision, now, grade, solutionId, JSON.stringify(revlog)],
        );
      } else {
        await tx.query(
          `UPDATE tracker_attempts
           SET created_at = $3, grade = $4, revlog = $5
           WHERE slug = $1 AND revision = $2`,
          [slug, keep.revision, now, grade, JSON.stringify(revlog)],
        );
      }
    } else {
      await tx.query(
        `INSERT INTO tracker_attempts (slug, revision, created_at, grade, solution_id, revlog)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [slug, state.revision, now, grade, solutionId, JSON.stringify(revlog)],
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

/** Rate selected catalog problems Easy without solution paste — for fast catch-up. */
export async function markKnown(
  tx: Client,
  problems: Problem[],
  now = new Date(),
): Promise<{ marked: string[]; skipped: string[] }> {
  const marked: string[] = [];
  const skipped: string[] = [];
  const today = dayKey(now);
  const order = new Map(catalog.map((item, index) => [item.slug, index]));
  const sorted = problems.slice().sort((a, b) =>
    (order.get(a.slug) ?? Number.MAX_SAFE_INTEGER) - (order.get(b.slug) ?? Number.MAX_SAFE_INTEGER),
  );
  let markIndex = 0;
  for (const problem of sorted) {
    const state = await tx.query<{ revision: number; solved: boolean }>(
      `SELECT p.revision,
              (COALESCE(a.solved, FALSE) OR EXISTS (
                SELECT 1 FROM tracker_solutions s WHERE s.slug = p.slug
              )) AS solved
       FROM tracker_problems p
       CROSS JOIN LATERAL (
         SELECT bool_or(grade > 1) AS solved FROM tracker_attempts WHERE slug = p.slug
       ) a
       WHERE p.slug = $1`,
      [problem.slug],
    );
    if (state.rows[0]?.solved) {
      skipped.push(problem.slug);
      continue;
    }
    const revision = state.rows[0]?.revision ?? 0;
    await save(tx, problem, { revision, grade: 4 }, now);
    // Spread first Easy dues so a bulk catch-up does not cliff on one calendar day.
    const offset = markIndex % 14;
    markIndex += 1;
    if (offset > 0) {
      const { rows: [row] } = await tx.query<{ card: StoredCard }>(
        "SELECT card FROM tracker_problems WHERE slug = $1",
        [problem.slug],
      );
      if (row?.card) {
        const scheduledDays = Math.min(
          MAX_INTERVAL_DAYS,
          Math.max(1, Math.round(row.card.scheduledDays) + offset),
        );
        const dueAt = studyDate(today, scheduledDays);
        const due = dayKey(dueAt);
        const card = {
          ...row.card,
          scheduledDays,
          dueAt: dueAt.toISOString(),
        };
        await tx.query(
          "UPDATE tracker_problems SET card = $2, due = $3 WHERE slug = $1",
          [problem.slug, JSON.stringify(card), due],
        );
      }
    }
    marked.push(problem.slug);
  }
  return { marked, skipped };
}

export async function exportData(tx: Client) {
  return {
    version: 1,
    problems: (await tx.query(
      `SELECT p.slug, title, topic, difficulty, revision, card, due::text, b.solution_id AS "bestId"
       FROM tracker_problems p LEFT JOIN tracker_best b USING (slug) ORDER BY p.slug`,
    )).rows,
    attempts: (await tx.query("SELECT * FROM tracker_attempts ORDER BY slug, revision")).rows,
    solutions: (await tx.query("SELECT * FROM tracker_solutions ORDER BY slug, revision")).rows,
  };
}
