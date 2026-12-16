import { expect, test } from "@playwright/test";
import { createHash, randomUUID } from "node:crypto";

test.skip(!process.env.MAPSTEPS_E2E_DB_API, "Requires a configured API and PostgreSQL database.");

test("signup, save project, reopen it and explain missing AI provider", async ({ page, request }) => {
  let token:string|null=null;
  try{
    await page.goto("/");
    await page.getByRole("button", { name: "+" }).click();
    await page.getByRole("button", { name: "Create account" }).first().click();
    const email=`e2e-${Date.now()}@example.test`;
    await page.getByPlaceholder("Your name").fill("MAPSTEPS E2E");
    await page.getByPlaceholder("you@example.com").fill(email);
    await page.getByPlaceholder("Password").fill("SecureE2EPassword123!");
    await page.getByRole("button", { name: "Create account" }).last().click();
    await expect(page.getByText("No projects yet")).toBeVisible();
    await page.getByRole("button", { name: /New project/ }).last().click();
    await page.getByPlaceholder("e.g. NDVI analysis - Taoyuan").fill("End-to-end GIS assignment");
    await page.getByPlaceholder("Paste your assignment or describe what you need to accomplish...").fill("Use ArcGIS Pro to calculate NDVI from Band 4 and Band 5.");
    await page.getByRole("button", { name: /Create project/ }).last().click();
    await expect(page.getByRole("heading", { name: "End-to-end GIS assignment" })).toBeVisible();
    await page.getByRole("button", { name: "Open project workspace" }).click();
    await expect(page.getByRole("heading", { name: "End-to-end GIS assignment" }).last()).toBeVisible();
    await page.getByRole("button", { name: "Analyze assignment" }).click();
    await expect(page.getByText(/AI provider is not configured/)).toBeVisible();
    token=await page.evaluate(()=>localStorage.getItem("mapsteps_token"));
    const projects=await request.get("http://localhost:4000/api/projects",{headers:{authorization:`Bearer ${token}`}});
    expect(projects.ok()).toBeTruthy();
    const rows=(await projects.json()).projects;
    expect(rows.some((p:{title:string})=>p.title==="End-to-end GIS assignment")).toBeTruthy();
  }finally{
    token=token||await page.evaluate(()=>localStorage.getItem("mapsteps_token")).catch(()=>null);
    if(token)await request.delete("http://localhost:4000/api/auth/me",{headers:{authorization:`Bearer ${token}`}}).catch(()=>undefined);
  }
});

test("account deletion requires exact typed confirmation and revokes the account", async ({ page, request }) => {
  await page.goto("/");
  await page.getByRole("button",{name:"+"}).click();
  await page.getByRole("button",{name:"Create account"}).first().click();
  const email=`delete-e2e-${Date.now()}@example.test`;
  await page.getByPlaceholder("Your name").fill("Delete E2E");
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByPlaceholder("Password").fill("SecureDeletePassword123!");
  await page.getByRole("button",{name:"Create account"}).last().click();
  const token=await page.evaluate(()=>localStorage.getItem("mapsteps_token"));
  await page.locator(".sidebar-bottom .nav-item").first().click();
  await page.getByRole("button",{name:"Delete account and all project data"}).click();
  const confirm=page.getByRole("button",{name:"Permanently delete account"});
  await expect(confirm).toBeDisabled();
  await page.locator(".modal input").last().fill("DELETE");
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(page.getByText("Account and stored project data were deleted.")).toBeVisible();
  const me=await request.get("http://localhost:4000/api/auth/me",{headers:{authorization:`Bearer ${token}`}});
  expect(me.status()).toBe(401);
});

test("project map shows an uploaded GeoJSON layer and removes test accounts afterwards", async ({ page, request }) => {
  let token:string|null=null;
  try{
    await page.goto("/");
    await page.getByRole("button", { name: "+" }).click();
    await page.getByRole("button", { name: "Create account" }).first().click();
    const email=`e2e-map-${Date.now()}@example.test`;
    await page.getByPlaceholder("Your name").fill("MAPSTEPS Map E2E");
    await page.getByPlaceholder("you@example.com").fill(email);
    await page.getByPlaceholder("Password").fill("SecureE2EPassword123!");
    await page.getByRole("button", { name: "Create account" }).last().click();
    await expect(page.getByText("No projects yet")).toBeVisible();
    await page.getByRole("button", { name: /New project/ }).last().click();
    await page.getByPlaceholder("e.g. NDVI analysis - Taoyuan").fill("Map E2E project");
    await page.getByRole("button", { name: /Create project/ }).last().click();
    await expect(page.getByRole("heading", { name: "Map E2E project" })).toBeVisible();
    await page.getByRole("button", { name: "Open project workspace" }).click();
    await expect(page.locator(".project-map")).toBeVisible();
    const geojson={type:"FeatureCollection",features:[{type:"Feature",geometry:{type:"Point",coordinates:[121.2167,24.9936]},properties:{name:"Taoyuan"}}]};
    await page.locator('input[accept*="geojson"]').setInputFiles({name:"e2e-test-area.geojson",mimeType:"application/geo+json",buffer:Buffer.from(JSON.stringify(geojson))});
    await expect(page.getByText("e2e-test-area")).toBeVisible();
    await expect(page.getByText("1 features").or(page.getByText("1 ??i t??ng")).or(page.getByText("1 ???"))).toBeVisible();
    token=await page.evaluate(()=>localStorage.getItem("mapsteps_token"));
    const projectList=await request.get("http://localhost:4000/api/projects",{headers:{authorization:`Bearer ${token}`}});
    const project=(await projectList.json()).projects.find((item:{title:string})=>item.title==="Map E2E project");
    const storedLayers=await request.get(`http://localhost:4000/api/projects/${project.id}/layers`,{headers:{authorization:`Bearer ${token}`}});
    const layer=(await storedLayers.json()).layers[0];
    const layerRow=page.locator(".map-layer-row").filter({hasText:"e2e-test-area"});
    await layerRow.getByRole("button",{name:"Validate GeoJSON"}).click();
    await expect(layerRow.locator(".validation-result")).toContainText("passed");
    const validations=await request.get(`http://localhost:4000/api/projects/${project.id}/layers/${layer.id}/validations`,{headers:{authorization:`Bearer ${token}`}});
    expect(validations.ok()).toBeTruthy();
    expect((await validations.json()).validations[0].result.status).toBe("passed");
    await page.locator(".document-row").filter({ hasText: "e2e-test-area" }).getByRole("button", { name: "Remove" }).click();
    await expect(page.getByText("e2e-test-area")).toHaveCount(0);
    expect(project).toBeTruthy();
    const evidence=await request.get(`http://localhost:4000/api/projects/${project.id}/evidence`,{headers:{authorization:`Bearer ${token}`}});
    expect(evidence.ok()).toBeTruthy();
    const mapEvents=(await evidence.json()).events as Array<{event_type:string;event_data:Record<string,unknown>}>;
    const eventTypes=mapEvents.map((event)=>event.event_type);
    expect(eventTypes).toContain("map_layer.uploaded");
    expect(eventTypes).toContain("map_layer.deleted");
    const uploadedEvent=mapEvents.find((event)=>event.event_type==="map_layer.uploaded");
    expect(uploadedEvent?.event_data.contentSha256).toBe(createHash("sha256").update(JSON.stringify(geojson)).digest("hex"));
  }finally{
    token=token||await page.evaluate(()=>localStorage.getItem("mapsteps_token")).catch(()=>null);
    if(token)await request.delete("http://localhost:4000/api/auth/me",{headers:{authorization:`Bearer ${token}`}}).catch(()=>undefined);
  }
});

test("Project Passport is created, owner-scoped, versioned and exported as a PDF", async ({ request }) => {
  let ownerToken: string | null = null;
  let otherToken: string | null = null;
  try {
    const ownerEmail = `passport-owner-${randomUUID()}@example.test`;
    const ownerSignup = await request.post("http://localhost:4000/api/auth/register", {
      data: { name: "Passport owner", email: ownerEmail, password: "SecurePassportPassword123!" },
    });
    expect(ownerSignup.status()).toBe(201);
    ownerToken = (await ownerSignup.json()).token;
    const ownerHeaders = { authorization: `Bearer ${ownerToken}` };

    const create = await request.post("http://localhost:4000/api/projects", {
      headers: ownerHeaders,
      data: { title: "Passport E2E", description: "User-recorded objective for an E2E project.", software: "QGIS", language: "en" },
    });
    expect(create.status()).toBe(201);
    const projectId = (await create.json()).project.id as string;
    const layerUpload = await request.post(`http://localhost:4000/api/projects/${projectId}/layers`, {
      headers: ownerHeaders,
      data: { name: "passport-validation", geojson: { type: "FeatureCollection", features: [{ type: "Feature", geometry: { type: "Point", coordinates: [121, 25] }, properties: { source: "E2E" } }] } },
    });
    expect(layerUpload.status()).toBe(201);
    const layerId = (await layerUpload.json()).layer.id as string;
    const validationResponse = await request.post(`http://localhost:4000/api/projects/${projectId}/layers/${layerId}/validate`, { headers: ownerHeaders });
    expect(validationResponse.status()).toBe(201);
    expect((await validationResponse.json()).validation.result.status).toBe("passed");

    const initial = await request.get(`http://localhost:4000/api/projects/${projectId}/passport`, { headers: ownerHeaders });
    expect(initial.ok()).toBeTruthy();
    const initialBody = await initial.json();
    expect(initialBody.passport.objective).toBe("User-recorded objective for an E2E project.");
    expect(initialBody.passport.version).toBe(1);
    expect(initialBody.evidence.notice).toContain("not independent validation");
    expect(initialBody.evidence.processingEvents.map((event: { event_type: string }) => event.event_type)).toContain("project.created");
    expect(initialBody.evidence.processingEvents.map((event: { event_type: string }) => event.event_type)).toContain("passport.created");

    const sourceBytes = Buffer.from("Observed source bytes for SHA-256 provenance.");
    const upload = await request.post(`http://localhost:4000/api/projects/${projectId}/documents`, {
      headers: ownerHeaders,
      multipart: { files: { name: "source-record.txt", mimeType: "text/plain", buffer: sourceBytes } },
    });
    expect(upload.status()).toBe(201);
    const uploadedDocument = (await upload.json()).documents[0];
    expect(uploadedDocument.content_sha256).toBe(createHash("sha256").update(sourceBytes).digest("hex"));

    const saved = await request.put(`http://localhost:4000/api/projects/${projectId}/passport`, {
      headers: ownerHeaders,
      data: {
        objective: "Create a documented NDVI workflow.",
        dataSources: [{ datasetName: "Landsat 8 scene", provider: "USGS EarthExplorer", datasetVersion: "Collection 2", downloadDate: "2026-01-05", sourceUrl: "https://earthexplorer.usgs.gov/" }],
        coordinateReferenceSystem: "EPSG:4326 (owner-recorded; not independently validated)",
        processingMethods: [{ name: "NDVI", software: "QGIS", softwareVersion: "3.x", parameters: "NIR and red bands; parameters recorded by project owner." }],
        technicalNotes: "Test note.",
        limitations: "Test limitation.",
        reproducibilityNotes: "Use the same scene and recorded parameters.",
      },
    });
    expect(saved.ok()).toBeTruthy();
    const savedPassport = (await saved.json()).passport;
    expect(savedPassport.version).toBe(2);
    expect(savedPassport.dataSources[0].datasetName).toBe("Landsat 8 scene");
    const revisionsResponse = await request.get(`http://localhost:4000/api/projects/${projectId}/passport/revisions`, { headers: ownerHeaders });
    expect(revisionsResponse.ok()).toBeTruthy();
    const revisions = (await revisionsResponse.json()).revisions;
    expect(revisions.map((revision: { version: number }) => revision.version)).toEqual([2, 1]);
    const evidenceResponse = await request.get(`http://localhost:4000/api/projects/${projectId}/evidence`, { headers: ownerHeaders });
    expect(evidenceResponse.ok()).toBeTruthy();
    const evidenceEvents = (await evidenceResponse.json()).events as Array<{ event_type: string; event_data: Record<string, unknown> }>;
    expect(evidenceEvents.some((event) => event.event_type === "passport.revised" && event.event_data.version === 2)).toBeTruthy();
    expect(evidenceEvents.some((event) => event.event_type === "document.uploaded" && event.event_data.contentSha256 === uploadedDocument.content_sha256)).toBeTruthy();

    const otherSignup = await request.post("http://localhost:4000/api/auth/register", {
      data: { name: "Other owner", email: `passport-other-${randomUUID()}@example.test`, password: "SecurePassportPassword123!" },
    });
    expect(otherSignup.status()).toBe(201);
    otherToken = (await otherSignup.json()).token;
    const otherHeaders = { authorization: `Bearer ${otherToken}` };
    expect((await request.get(`http://localhost:4000/api/projects/${projectId}/passport`, { headers: otherHeaders })).status()).toBe(404);
    expect((await request.get(`http://localhost:4000/api/projects/${projectId}/passport/revisions`, { headers: otherHeaders })).status()).toBe(404);
    expect((await request.get(`http://localhost:4000/api/projects/${projectId}/evidence`, { headers: otherHeaders })).status()).toBe(404);
    expect((await request.get(`http://localhost:4000/api/projects/${projectId}/layers/${layerId}/validations`, { headers: otherHeaders })).status()).toBe(404);
    expect((await request.post(`http://localhost:4000/api/projects/${projectId}/layers/${layerId}/validate`, { headers: otherHeaders })).status()).toBe(404);
    expect((await request.get(`http://localhost:4000/api/projects/${projectId}/passport.pdf`, { headers: otherHeaders })).status()).toBe(404);

    const pdf = await request.get(`http://localhost:4000/api/projects/${projectId}/passport.pdf`, { headers: ownerHeaders });
    expect(pdf.ok()).toBeTruthy();
    expect(pdf.headers()["content-type"]).toContain("application/pdf");
    expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");
  } finally {
    if (ownerToken) await request.delete("http://localhost:4000/api/auth/me", { headers: { authorization: `Bearer ${ownerToken}` } }).catch(() => undefined);
    if (otherToken) await request.delete("http://localhost:4000/api/auth/me", { headers: { authorization: `Bearer ${otherToken}` } }).catch(() => undefined);
  }
});

test("Project Passport is editable from the workspace and downloads its real PDF", async ({ page, request }) => {
  let token: string | null = null;
  try {
    await page.goto("/");
    await page.getByRole("button", { name: "+" }).click();
    await page.getByRole("button", { name: "Create account" }).first().click();
    const email = `passport-ui-${randomUUID()}@example.test`;
    await page.getByPlaceholder("Your name").fill("Passport UI E2E");
    await page.getByPlaceholder("you@example.com").fill(email);
    await page.getByPlaceholder("Password").fill("SecurePassportUiPassword123!");
    await page.getByRole("button", { name: "Create account" }).last().click();
    await expect(page.getByText("No projects yet")).toBeVisible();
    await page.getByRole("button", { name: /New project/ }).last().click();
    await page.getByPlaceholder("e.g. NDVI analysis - Taoyuan").fill("Passport UI project");
    await page.getByPlaceholder("Paste your assignment or describe what you need to accomplish...").fill("Document my processing decisions.");
    await page.getByRole("button", { name: /Create project/ }).last().click();
    await page.getByRole("button", { name: "Open project workspace" }).click();

    const passport = page.locator(".passport-section");
    await expect(passport.getByRole("heading", { name: /Project Passport/ })).toBeVisible();
    await expect(passport.locator(".passport-event-history").getByText("Project created")).toBeVisible();
    await passport.getByLabel("Project objective").fill("Document a reproducible GIS workflow.");
    await passport.getByRole("button", { name: "Add data source" }).click();
    await passport.getByLabel("Dataset name 1").fill("Owner-recorded dataset");
    await passport.getByLabel("Provider / source").fill("Public portal");
    await passport.getByLabel("Coordinate reference system (CRS)").fill("EPSG:4326");
    await passport.getByRole("button", { name: "Add method" }).click();
    await passport.getByLabel("Method / algorithm 1").fill("Reprojection");
    await passport.getByRole("button", { name: "Save Passport" }).click();
    await expect(passport.getByRole("status")).toContainText("Passport saved");
    await expect(passport.getByText("Not independently validated")).toBeVisible();
    await expect(passport.locator(".passport-event-history").getByText("Project Passport revised")).toBeVisible();

    await passport.getByRole("button", { name: "Revision history" }).click();
    await expect(passport.locator(".passport-history").getByText("Version 2")).toBeVisible();
    const download = page.waitForEvent("download");
    await passport.getByRole("button", { name: "Export Passport PDF" }).click();
    expect((await download).suggestedFilename()).toMatch(/mapsteps-passport-[a-f0-9]{8}\.pdf/);
    token = await page.evaluate(() => localStorage.getItem("mapsteps_token"));
  } finally {
    token = token || await page.evaluate(() => localStorage.getItem("mapsteps_token")).catch(() => null);
    if (token) {
      await request.delete("http://localhost:4000/api/auth/me", { headers: { authorization: `Bearer ${token}` } }).catch(() => undefined);
    }
  }
});
