import { test } from "node:test";
import assert from "node:assert/strict";
import { providerReadiness } from "../dist/config.js";

test("provider readiness requires an endpoint, key, and chat model",()=>{
  assert.deepEqual(providerReadiness({baseUrl:"https://example.test/v1",apiKey:"secret"}),{ai:"not_configured",vision:"not_configured"});
  assert.deepEqual(providerReadiness({baseUrl:"https://example.test/v1",apiKey:"secret",model:"chat-model"}),{ai:"configured",vision:"configured"});
  assert.deepEqual(providerReadiness({baseUrl:"https://example.test/v1",apiKey:"secret",visionModel:"vision-model"}),{ai:"not_configured",vision:"configured"});
  assert.deepEqual(providerReadiness({baseUrl:"https://example.test/v1",model:"chat-model"}),{ai:"not_configured",vision:"not_configured"});
});
