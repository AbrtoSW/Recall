import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Database } from "./connection";

export async function migrate(db: Database) {
  const sql = await readFile(join(process.cwd(), "src/db/migrations/001_tracker.sql"), "utf8");
  await db.transaction(async (tx) => {
    await tx.exec(sql);
  });
}
