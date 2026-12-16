// Applies database/schema.sql followed by every file in database/migrations in
// filename order. All statements are written to be idempotent, so running this
// repeatedly on an existing database is safe.
// Usage: DATABASE_URL=... npm --prefix backend run db:migrate
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import "dotenv/config";

const here = path.dirname(fileURLToPath(import.meta.url));
const databaseRoot = path.join(here, "..", "..", "database");
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set. Nothing was applied.");
  process.exit(1);
}

const client = new pg.Client({
  connectionString,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
});
await client.connect();

try {
  await client.query(await readFile(path.join(databaseRoot, "schema.sql"), "utf8"));
  console.log("applied schema.sql");

  const names = (await readdir(path.join(databaseRoot, "migrations")))
    .filter((name) => name.endsWith(".sql"))
    .sort();

  for (const name of names) {
    const sql = await readFile(path.join(databaseRoot, "migrations", name), "utf8");
    await client.query(sql);
    console.log("applied " + name);
  }
  console.log("Database is up to date (" + (names.length + 1) + " files).");
} finally {
  await client.end();
}
