import { getMigrations } from "better-auth/db/migration";
import { Pool } from "pg";
import { isPreview, rateLimit } from "../src/lib/auth-policy";

async function migrate() {
  const connectionString = process.env.DATABASE_URL;
  if (isPreview(process.env) || !connectionString?.trim()) {
    throw new Error("Set DATABASE_URL outside of preview deployments.");
  }
  const database = new Pool({ connectionString, max: 1 });
  try {
    const plan = await getMigrations({ database, rateLimit });
    if (plan.schemaProblems.length) throw new Error(plan.schemaProblems.join("\n"));
    await plan.runMigrations();
    console.log("Better Auth tables are up to date.");
  } finally {
    await database.end();
  }
}

migrate().catch(() => {
  console.error("Auth migration failed. Check the deployment, DATABASE_URL and database schema.");
  process.exitCode = 1;
});
