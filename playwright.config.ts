import { defineConfig, devices } from "@playwright/test";

const useBlobReporter = Boolean(process.env.PLAYWRIGHT_DOCKER || process.env.CI);

export default defineConfig({
  testDir: "playwright",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR ?? "test-results",
  reporter: useBlobReporter
    ? [["blob"], ["line"], ["./playwright/heal/reporter.ts"]]
    : [["html"], ["./playwright/heal/reporter.ts"]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "api", testMatch: "**/api/**/*.spec.ts" },
    {
      name: "api-catalog",
      testMatch: "**/api-catalog/**/*.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "chromium",
      testIgnore: ["**/api/**", "**/api-catalog/**"],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      testIgnore: ["**/api/**", "**/api-catalog/**"],
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      testIgnore: ["**/api/**", "**/api-catalog/**"],
      use: { ...devices["Desktop Safari"] },
    },
  ],
});
