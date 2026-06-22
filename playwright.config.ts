import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  snapshotDir: "tests/__screenshots__",
  fullyParallel: true,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5173",
  },
  webServer: {
    command: "bun run dev",
    url: "http://localhost:5173",
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [
    { name: "mobile",  use: { ...devices["iPhone 13"], viewport: { width: 375, height: 812 } } },
    { name: "tablet",  use: { viewport: { width: 768, height: 1024 } } },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
  ],
});