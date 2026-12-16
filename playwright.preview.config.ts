import { defineConfig, devices } from "@playwright/test";

const npm = process.platform === "win32" ? "npm.cmd" : "npm";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "public-preview.spec.ts",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4180/mapsteps-ai/",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "chromium-mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `${npm} run preview -- --host 127.0.0.1 --port 4180 --strictPort`,
    url: "http://127.0.0.1:4180/mapsteps-ai/",
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    // `vite preview` serves the build under the same base path it was built with.
    env: { VITE_BASE_PATH: "/mapsteps-ai/" },
  },
});
