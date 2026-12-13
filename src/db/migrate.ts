import { postgres } from "./connection";
import { migrate } from "./schema";

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL to migrate PostgreSQL.");
  const db = postgres(process.env.DATABASE_URL);
  try {
    await migrate(db);
  } finally {
    await db.close();
  }
}

main().catch(() => {
  console.error("Tracker migration failed. Check DATABASE_URL and database permissions.");
  process.exitCode = 1;
});
