import { defineConfig, devices } from "@playwright/test";

const port = 3200, ci = !!process.env.CI;
/** Builds the shop and serves it with its own data folder, so these tests never touch real orders or products. */
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  workers: ci ? 2 : 4,
  timeout: 30_000,
  reporter: ci ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  use: { baseURL: `http://localhost:${port}`, channel: ci ? undefined : "chrome", trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: ci ? undefined : "chrome", viewport: { width: 1440, height: 900 } }, testIgnore: /mobile|admin/ },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: ci ? undefined : "chrome" }, testMatch: /mobile/ },
    // these change the catalogue, so they wait until the shop tests have finished
    { name: "admin", use: { ...devices["Desktop Chrome"], channel: ci ? undefined : "chrome", viewport: { width: 1440, height: 900 } }, testMatch: /admin/, dependencies: ["desktop", "mobile"] },
  ],
  webServer: { command: `node scripts/clean-data.mjs data/e2e && npm run build && npx next start -p ${port}`, port, timeout: 180_000, reuseExistingServer: false, env: { FORMA_DATA_DIR: "data/e2e" } },
});
