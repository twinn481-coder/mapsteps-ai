// Reports whether backend/.env already holds an AI key, without revealing it.
// Usage: node scripts/check-ai-key.js
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(here, "..", "backend", ".env");
if (!fs.existsSync(envPath)) {
  console.log("backend/.env not found at " + envPath);
  process.exit(1);
}
const text = fs.readFileSync(envPath, "utf8");
const read = (name) => {
  const match = text.match(new RegExp("^" + name + "=(.*)$", "m"));
  return match ? match[1].trim() : "";
};
const key = read("AI_API_KEY").replace(/^["']|["']$/g, "");
const base = read("AI_BASE_URL");
const model = read("AI_MODEL");
const vision = read("AI_VISION_MODEL");

const mask = (value) => value ? `${value.slice(0, 5)}...${value.slice(-4)} (${value.length} chars)` : "EMPTY";
console.log("file      : " + envPath);
console.log("AI_BASE_URL: " + (base || "EMPTY"));
console.log("AI_MODEL   : " + (model || "EMPTY"));
console.log("AI_VISION_MODEL: " + (vision || "EMPTY"));
console.log("AI_API_KEY : " + mask(key));
if (key && /\s/.test(key)) console.log("\nWarning: the key contains whitespace. Remove spaces or line breaks.");
if (key && !/^[A-Za-z0-9_-]{20,}$/.test(key)) console.log("\nWarning: the key contains characters typical of copied text (punctuation, quotes). Re-save just the key.");

// Accounts can also store their own encrypted key from Settings -> AI provider.
import { pathToFileURL } from "node:url";
let pg = null;
let accountKeyCount = 0;
try {
  pg = (await import(pathToFileURL(path.join(here, "..", "backend", "node_modules", "pg", "lib", "index.js")).href)).default;
} catch {
  console.log("\n(pg driver not found - skipping the per-account credential check)");
}
if (pg) {
  const databaseUrl = process.env.DATABASE_URL || read("DATABASE_URL");
  if (!databaseUrl) {
    console.log("\nDATABASE_URL is not set, so stored account keys cannot be checked.");
  } else {
    const client = new pg.Client({ connectionString: databaseUrl });
    try {
      await client.connect();
      const rows = await client.query(
        "SELECT u.email, a.base_url, a.model, a.vision_model, a.updated_at FROM ai_credentials a JOIN users u ON u.id = a.user_id ORDER BY a.updated_at DESC"
      );
      accountKeyCount = rows.rowCount;
      if (!rows.rowCount) {
        console.log("\nNo account has stored an AI key yet. Open the app, go to Settings -> AI provider and paste the key there.");
      } else {
        console.log("\nAccount keys stored on the server (encrypted, never shown):");
        for (const row of rows.rows) {
          const when = row.updated_at instanceof Date ? row.updated_at.toISOString().slice(0, 16).replace("T", " ") : String(row.updated_at);
          console.log(`  ${row.email}  ${row.model}  vision:${row.vision_model}  ${row.base_url}  updated ${when}`);
        }
        console.log("\nThese accounts can use AI right now, even when backend/.env holds no key.");
      }
    } catch (error) {
      console.log("\nCould not read stored account keys: " + (error instanceof Error ? error.message : String(error)));
    } finally {
      await client.end().catch(() => undefined);
    }
  }
}
if (!key && !accountKeyCount) process.exit(2);
console.log("\nServer-wide key present. Restart the API, then press 'Test AI connection' in Settings.");
