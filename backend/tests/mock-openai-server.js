// Local OpenAI-compatible stub used to verify the provider plumbing without a real key.
// Every response is a fixed fixture: this proves request shape, auth and parsing only.
import http from "node:http";

const port = Number(process.env.MOCK_OPENAI_PORT || 4599);
const expectedKey = process.env.MOCK_OPENAI_KEY || "test-key";
const model = process.env.MOCK_OPENAI_MODEL || "mock-gpt";

const analysis = {
  title: "NDVI change detection in Taoyuan",
  objective: "Compare vegetation index values between two Landsat scenes.",
  summary: "Mock provider output used only to verify request and response handling.",
  requirements: [{ text: "Two Landsat scenes for the same area", evidence: "explicit" }],
  software: ["QGIS"],
  inputs: ["Landsat scene A", "Landsat scene B"],
  method: ["Clip rasters", "Compute NDVI", "Compare classes"],
  outputs: ["NDVI difference map"],
  missingInformation: ["Exact acquisition dates"],
  risks: ["Cloud cover may bias results"],
  complexity: "medium",
};

const workflow = {
  steps: [
    {
      title: "Prepare the raw scenes",
      objective: "Confirm both scenes cover the study area",
      description: "Load both Landsat scenes and check the footprint and metadata before processing.",
      software: "QGIS",
      requiredInput: ["Landsat scene A", "Landsat scene B"],
      instructions: ["Open QGIS and add both raster layers", "Compare extents in the layer panel"],
      expectedResult: "Both scenes cover the same area",
      completionCriteria: ["Extents overlap"],
      checklist: ["Scenes loaded", "Metadata date recorded"],
      commonErrors: [{ error: "Wrong band order", fix: "Check the band assignment dialog" }],
    },
    {
      title: "Compute NDVI",
      objective: "Create an NDVI raster for each scene",
      description: "Use the raster calculator with the near-infrared and red bands.",
      software: "QGIS",
      requiredInput: ["Scene A bands", "Scene B bands"],
      instructions: ["Open Raster Calculator", "Enter (NIR - Red) / (NIR + Red)"],
      expectedResult: "Two NDVI rasters between -1 and 1",
      completionCriteria: ["Values stay in range"],
      checklist: ["NDVI A created", "NDVI B created"],
      commonErrors: [{ error: "Division by zero", fix: "Mask zero denominators" }],
    },
  ],
};

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

function reply(content) {
  return {
    id: "chatcmpl-mock",
    object: "chat.completion",
    model,
    choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
    usage: { prompt_tokens: 42, completion_tokens: 24, total_tokens: 66 },
  };
}

let calls = 0;

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/stats") {
    return send(res, 200, { calls, model });
  }
  if (req.method !== "POST" || !req.url.endsWith("/chat/completions")) {
    return send(res, 404, { error: { message: "Not found", code: "not_found" } });
  }
  const auth = req.headers.authorization || "";
  if (auth !== `Bearer ${expectedKey}`) {
    return send(res, 401, { error: { message: "Incorrect API key provided", code: "invalid_api_key" } });
  }
  let raw = "";
  req.on("data", (chunk) => { raw += chunk; });
  req.on("end", () => {
    calls += 1;
    let body = {};
    try { body = JSON.parse(raw); } catch { return send(res, 400, { error: { message: "Invalid JSON body" } }); }
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const system = String((messages[0] && messages[0].content) || "");
    const lastUser = String((messages[messages.length - 1] || {}).content || "");
    if (system.includes("Analyze a technical assignment")) {
      return send(res, 200, reply("```json\n" + JSON.stringify(analysis) + "\n```"));
    }
    if (system.includes("Create an actionable technical assignment workflow")) {
      return send(res, 200, reply(JSON.stringify(workflow)));
    }
    if (/exactly one word: ready/i.test(lastUser)) {
      return send(res, 200, reply("ready"));
    }
    return send(res, 200, reply(`Mock provider answer to: ${lastUser.slice(0, 80)}`));
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Mock OpenAI provider listening on http://127.0.0.1:${port}/v1 (model ${model})`);
});
