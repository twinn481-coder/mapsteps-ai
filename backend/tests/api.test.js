import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
let server;
let base;

before(async () => {
  const portServer = createServer();
  await new Promise(resolve => portServer.listen(0, "127.0.0.1", resolve));
  const port = portServer.address().port;
  await new Promise(resolve => portServer.close(resolve));
  base = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, [path.join(root, "dist", "server.js")], {
    cwd: root,
    env: { ...process.env, PORT: String(port), DATABASE_URL: "", JWT_SECRET: "", AI_BASE_URL: "", AI_API_KEY: "", AI_MODEL: "", UPLOADS_DISABLED: "1" },
    stdio: "ignore",
  });
  let ready = false;
  for (let i = 0; i < 50; i++) {
    try { await fetch(`${base}/api/health`); ready = true; break; }
    catch { await new Promise(resolve => setTimeout(resolve, 100)); }
  }
  assert.ok(ready, "API server should start and answer health requests");
});

after(() => {
  if (server && !server.killed) server.kill();
});

test("health endpoint reports unconfigured services honestly", async () => {
  const response = await fetch(`${base}/api/health`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.database, "not_configured");
  assert.equal(body.ai, "not_configured");
  assert.equal(body.vision, "not_configured");
  assert.equal(body.uploads, "disabled");
  assert.equal(body.status, "needs_configuration");
});

test("project data is not available without authentication", async () => {
  const response = await fetch(`${base}/api/projects`);
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "Authentication required." });
});

test("private knowledge-base endpoints require authentication", async () => {
  for (const [url, options] of [
    ["/api/knowledge-base", {}],
    ["/api/knowledge-base/documents", { method: "POST" }],
    ["/api/knowledge-base/documents/00000000-0000-4000-8000-000000000000", { method: "DELETE" }],
  ]) {
    const response = await fetch(`${base}${url}`, options);
    assert.equal(response.status, 401, `${options.method || "GET"} ${url} must not expose private files`);
  }
});
