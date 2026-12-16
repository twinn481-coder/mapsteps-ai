import { expect, test } from "@playwright/test";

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
    await page.locator(".document-row").filter({ hasText: "e2e-test-area" }).getByRole("button", { name: "Remove" }).click();
    await expect(page.getByText("e2e-test-area")).toHaveCount(0);
    token=await page.evaluate(()=>localStorage.getItem("mapsteps_token"));
    const layers=await request.get("http://localhost:4000/api/projects",{headers:{authorization:`Bearer ${token}`}});
    expect(layers.ok()).toBeTruthy();
  }finally{
    token=token||await page.evaluate(()=>localStorage.getItem("mapsteps_token")).catch(()=>null);
    if(token)await request.delete("http://localhost:4000/api/auth/me",{headers:{authorization:`Bearer ${token}`}}).catch(()=>undefined);
  }
});
