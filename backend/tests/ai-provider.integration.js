// Verifies the OpenAI-compatible provider path end to end against a running API that is
// pointed at the local mock provider. No real model is called and no AI output is stored
// as if it were real: the goal is to prove request shape, auth, parsing, persistence and
// usage accounting work.
import test from "node:test";
import assert from "node:assert/strict";

const apiUrl = process.env.MAPSTEPS_AI_TEST_API;

const base = String(apiUrl || "").replace(/\/$/, "");

async function call(path, options = {}, token) {
  const headers = { "content-type": "application/json", ...(options.headers || {}) };
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(`${base}${path}`, { ...options, headers, body: options.body ? JSON.stringify(options.body) : undefined });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: response.status, data };
}

test("OpenAI-compatible provider is exercised for analysis, workflow, chat and diagnostics", { skip: !apiUrl && "Set MAPSTEPS_AI_TEST_API to an API instance configured with the mock provider." }, async () => {
  const email = `ai-${Date.now()}@example.test`;
  const registered = await call("/api/auth/register", { method: "POST", body: { email, password: "SecureAiTest123!", name: "AI provider test" } });
  assert.equal(registered.status, 201, JSON.stringify(registered.data));
  const token = registered.data.token;
  assert.ok(token, "registration must return a token");

  const mockUrl = process.env.MAPSTEPS_MOCK_BASE_URL || "http://127.0.0.1:4599/v1";
  const mockKey = process.env.MAPSTEPS_MOCK_KEY || "test-key";
  const mockModel = process.env.MAPSTEPS_MOCK_MODEL || "mock-gpt";

  const emptyCredentials = await call("/api/ai/credentials", {}, token);
  assert.equal(emptyCredentials.status, 200);
  assert.equal(emptyCredentials.data.hasKey, false, "a new account must start without stored credentials");

  const saved = await call("/api/ai/credentials", { method: "PUT", body: { baseUrl: mockUrl, model: mockModel, visionModel: mockModel, apiKey: mockKey } }, token);
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
  assert.equal(saved.data.source, "user", "the account must take precedence over backend/.env");
  assert.equal(saved.data.hasKey, true);
  assert.equal(saved.data.apiKey, undefined, "the API key must never be returned to the browser");

  const missingKey = await call("/api/ai/credentials", { method: "PUT", body: { baseUrl: mockUrl, model: mockModel } }, token);
  assert.equal(missingKey.status, 200, "a blank key keeps the stored one");
  assert.equal(missingKey.data.hasKey, true);

  const rejected = await call("/api/ai/credentials", { method: "PUT", body: { baseUrl: mockUrl, model: mockModel, apiKey: "powershell -ExecutionPolicy Bypass -File script.ps1" } }, token);
  assert.equal(rejected.status, 400, "a pasted command instead of a key must be rejected: " + JSON.stringify(rejected.data));

  const diagnosis = await call("/api/ai/test", { method: "POST" }, token);
  assert.equal(diagnosis.status, 200, JSON.stringify(diagnosis.data));
  assert.equal(diagnosis.data.ok, true);
  assert.equal(diagnosis.data.reply, "ready");
  assert.equal(diagnosis.data.source, "user");
  assert.ok(diagnosis.data.model, "diagnostics must report the configured model");

  const project = await call("/api/projects", { method: "POST", body: { title: "Mock provider check", description: "Compare NDVI between two Landsat scenes.", software: "QGIS" } }, token);
  assert.equal(project.status, 201, JSON.stringify(project.data));
  const projectId = project.data.project.id;

  const analyzed = await call(`/api/projects/${projectId}/analyze`, { method: "POST", body: { language: "en" } }, token);
  assert.equal(analyzed.status, 200, JSON.stringify(analyzed.data));
  assert.equal(analyzed.data.analysis.title, "NDVI change detection in Taoyuan");

  const workflow = await call(`/api/projects/${projectId}/workflow`, { method: "POST", body: { language: "en" } }, token);
  assert.equal(workflow.status, 200, JSON.stringify(workflow.data));
  assert.equal(workflow.data.steps.length, 2);
  assert.equal(workflow.data.steps[0].title, "Prepare the raw scenes");

  const chat = await call(`/api/projects/${projectId}/chat`, { method: "POST", body: { message: "Which bands are used for NDVI?", language: "en" } }, token);
  assert.equal(chat.status, 200, JSON.stringify(chat.data));
  assert.match(chat.data.answer || "", /Mock provider answer/);

  const usage = await call("/api/usage", {}, token);
  assert.equal(usage.status, 200);
  assert.ok(usage.data.requests >= 3, "analysis, workflow and chat must be counted");
  assert.ok(usage.data.tokensUsed > 0, "token usage must be recorded from provider responses");

  const removed = await call("/api/ai/credentials", { method: "DELETE" }, token);
  assert.equal(removed.status, 200, JSON.stringify(removed.data));
  assert.equal(removed.data.source !== "user", true, "removing must drop the stored credentials");

  const afterRemoval = await call("/api/ai/test", { method: "POST" }, token);
  assert.equal(afterRemoval.status === 200 ? afterRemoval.data.source !== "user" : afterRemoval.status === 503, true, JSON.stringify(afterRemoval.data));
});
