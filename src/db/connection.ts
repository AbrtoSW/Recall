import { Pool } from "pg";

export interface Client {
  query<T extends Record<string, unknown>>(sql: string, values?: unknown[]): Promise<{ rows: T[] }>;
  exec(sql: string): Promise<unknown>;
}

export interface Database {
  transaction<T>(run: (client: Client) => Promise<T>, readOnly?: boolean): Promise<T>;
  close(): Promise<void>;
}

export function postgres(url: string): Database {
  const pool = new Pool({ connectionString: url, max: 4 });
  return {
    async transaction(run, readOnly = false) {
      const client = await pool.connect();
      try {
        await client.query(readOnly ? "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY" : "BEGIN");
        const value = await run({
          query: (sql, values) => client.query(sql, values),
          exec: (sql) => client.query(sql),
        });
        await client.query("COMMIT");
        return value;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

export async function embedded(directory?: string): Promise<Database> {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite(directory);
  return {
    transaction: (run) => db.transaction(run),
    close: () => db.close(),
  };
}
