import { DefaultScheduler, type DefaultSchedulerCard } from "ts-fsrs";
import type { Grade } from "./types";

/** Interview-prep cap: easy items still return within ~6 months instead of years. */
export const MAX_INTERVAL_DAYS = 180;

export const DEFAULT_RETENTION = 0.82;
export const LEGACY_RETENTION = 0.90;
const createScheduler = (desiredRetention: number) => DefaultScheduler({
  version: "FSRS-7",
  desiredRetention,
  enableShortTerm: false,
  learningSteps: [],
  relearningSteps: [],
  enableFuzz: false,
  maximumInterval: MAX_INTERVAL_DAYS,
});
const schedulers = new Map<number, ReturnType<typeof createScheduler>>();

const calendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function dayKey(date = new Date()) {
  return calendar.format(date);
}

// FSRS sees one timestamp per study day. UTC noon always lies on the same
// New York date, and successive days stay 24h apart through both DST changes.
export function studyDate(day: string, offset = 0) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date;
}

export type StoredCard = Omit<DefaultSchedulerCard, "dueAt" | "lastReviewAt"> & {
  dueAt: string;
  lastReviewAt: string;
};

export async function schedule(stored: StoredCard | null, today: string, retention = DEFAULT_RETENTION) {
  if (!schedulers.has(retention)) schedulers.set(retention, createScheduler(retention));
  const fsrs = await schedulers.get(retention)!;
  const now = studyDate(today);
  const card = stored
    ? { ...stored, dueAt: new Date(stored.dueAt), lastReviewAt: new Date(stored.lastReviewAt) }
    : fsrs.newCard({ now });

  // Use the very same FSRS result for a preview and a committed rating.
  // At 82% after Again, Hard can be under a day and Good just over a day.
  // Apply floors consistently so rounding cannot put Good before Hard.
  const gradeFloor: Record<Grade, number> = { 1: 1, 2: 2, 3: 4, 4: 7 };

  function rate(grade: Grade) {
    const { card: next, revlog } = fsrs.review({ card, grade, now });
    const raw = next.scheduledDays;
    // At the legacy setting only sub-day intervals used the floors.
    const floor = retention === LEGACY_RETENTION && raw >= 1 ? 1 : gradeFloor[grade];
    const scheduledDays = Math.max(floor, Math.round(raw));
    const dueAt = studyDate(today, scheduledDays);
    return {
      due: dayKey(dueAt),
      card: { ...next, scheduledDays, dueAt: dueAt.toISOString(), lastReviewAt: now.toISOString() },
      revlog,
    };
  }

  return {
    rate,
    previews: () => ({
      1: rate(1).due,
      2: rate(2).due,
      3: rate(3).due,
      4: rate(4).due,
    }),
  };
}

/** Replay grades oldest-first so a same-day edit can reschedule from pre-today state. */
export async function rebuildCard(
  attempts: { grade: Grade; day: string; retention?: number }[],
): Promise<StoredCard | null> {
  let card: StoredCard | null = null;
  for (const { grade, day, retention } of attempts) {
    card = (await schedule(card, day, retention)).rate(grade).card;
  }
  return card;
}
