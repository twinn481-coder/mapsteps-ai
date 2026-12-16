import { expect, test } from "@playwright/test";

test("GitHub Pages build is clearly read-only and does not expose backend actions", async ({ page }) => {
  // Resolve relative to the baseURL path (/mapsteps-ai/), not the server root.
  await page.goto("./");
  await expect(page.locator(".static-preview-banner")).toContainText("read-only preview");
  await expect(page.locator(".static-preview-banner")).toContainText("backend is deployed");
  await expect(page.getByRole("button", { name: /New project/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Start a GIS project/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Sign in/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Software library" })).toBeVisible();
});
