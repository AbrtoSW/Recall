import type { Dashboard, Detail, Problem, SettingsChange, Update } from "../lib/types";
import { embedded, postgres, type Database } from "./connection";
import { migrate } from "./schema";
import type { SubmissionImport } from "../lib/submission";
import { importAccepted } from "./tracker";
import {
  dedupeSameDayAttempts, exportData, markKnown, readDashboard, readDetail, save, saveSettings,
} from "./tracker";

export { ConflictError } from "./tracker";

async function connect(): Promise<Database> {
  if (process.env.DATABASE_URL) return postgres(process.env.DATABASE_URL);
  if (process.env.NODE_ENV !== "development" || process.env.VERCEL) {
    throw new Error("Missing DATABASE_URL");
  }
  const { seedDemo } = await import("./demo");
  const db = await embedded(".demo");
  try {
    await migrate(db);
    await db.transaction(seedDemo);
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}

// Keep just one embedded Postgres instance open across dev hot reloads.
const globalDb = globalThis as typeof globalThis & { trackerDb?: Promise<Database> };
function database() {
  return globalDb.trackerDb ??= connect().catch((error) => {
    delete globalDb.trackerDb;
    throw error;
  });
}

export async function dashboard(): Promise<Dashboard> {
  return (await database()).transaction(async (tx) => {
    await dedupeSameDayAttempts(tx);
    return readDashboard(tx);
  });
}

export async function detail(problem: Problem): Promise<Detail> {
  return (await database()).transaction(async (tx) => {
    await dedupeSameDayAttempts(tx, problem.slug);
    return readDetail(tx, problem);
  });
}

export async function update(problem: Problem, change: Update): Promise<void> {
  await (await database()).transaction((tx) => save(tx, problem, change));
}

export async function updateSettings(change: SettingsChange) {
  return (await database()).transaction(tx => saveSettings(tx, change));
}

export async function know(problems: Problem[]) {
  return (await database()).transaction((tx) => markKnown(tx, problems));
}

export async function importSolution(problem: Problem, entry: SubmissionImport) {
  return (await database()).transaction(tx => importAccepted(tx, problem, entry));
}

export async function backup(): Promise<unknown> {
  return (await database()).transaction(exportData, true);
}
