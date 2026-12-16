import pg from "pg";
import "dotenv/config";

const { Pool } = pg;
export const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
      max: Number(process.env.DB_POOL_SIZE || 10),
      connectionTimeoutMillis: 5000,
    })
  : null;

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(sql: string, values: unknown[] = []) {
  if (!pool) throw new Error("Database is not configured. Set DATABASE_URL in backend/.env.");
  return pool.query<T>(sql, values);
}
