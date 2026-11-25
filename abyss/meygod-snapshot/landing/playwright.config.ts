import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: "http://localhost:3210",
  },
  webServer: {
    command: "pnpm dev -p 3210",
    url: "http://localhost:3210/festival/countdown",
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
