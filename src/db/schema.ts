import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Database } from "./connection";

export async function migrate(db: Database) {
  const migrations = await Promise.all(["001_tracker.sql", "002_study.sql", "003_known.sql", "004_solution_time.sql"].map(name =>
    readFile(join(process.cwd(), "src/db/migrations", name), "utf8")));
  await db.transaction(async (tx) => {
    for (const sql of migrations) await tx.exec(sql);
  });
}
