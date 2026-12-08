import { defineConfig, devices } from "@playwright/test";
import { cucumberReporter, defineBddProject } from "playwright-bdd";

const useBlobReporter = Boolean(process.env.PLAYWRIGHT_DOCKER || process.env.CI);

const bddUi = defineBddProject({
  name: "bdd",
  features: "playwright/bdd/features/ui/**/*.feature",
  featuresRoot: "playwright/bdd/features/ui",
  steps: "playwright/bdd/steps/ui/**/*.ts",
  outputDir: "playwright/bdd/.features-gen/ui",
  quotes: "double",
});

const bddApi = defineBddProject({
  name: "bdd-api",
  features: "playwright/bdd/features/api/**/*.feature",
  featuresRoot: "playwright/bdd/features/api",
  steps: "playwright/bdd/steps/api/**/*.ts",
  outputDir: "playwright/bdd/.features-gen/api",
  quotes: "double",
});

export default defineConfig({
  testDir: "playwright",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR ?? "test-results",
  reporter: useBlobReporter
    ? [
        ["blob"],
        ["line"],
        ["./playwright/heal/reporter.ts"],
        cucumberReporter("html", { outputFile: "cucumber-report/index.html" }),
      ]
    : [
        ["html"],
        ["./playwright/heal/reporter.ts"],
        cucumberReporter("html", { outputFile: "cucumber-report/index.html" }),
      ],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "api", testMatch: "**/api/**/*.spec.ts", testIgnore: ["**/bdd/**"] },
    {
      name: "api-catalog",
      testMatch: "**/api-catalog/**/*.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "chromium",
      testIgnore: ["**/api/**", "**/api-catalog/**", "**/bdd/**"],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      testIgnore: ["**/api/**", "**/api-catalog/**", "**/bdd/**"],
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      testIgnore: ["**/api/**", "**/api-catalog/**", "**/bdd/**"],
      use: { ...devices["Desktop Safari"] },
    },
    // These projects share one Redis cart. One worker each, API after UI.
    { ...bddUi, workers: 1, use: { ...devices["Desktop Chrome"] } },
    { ...bddApi, workers: 1, dependencies: ["bdd"] },
  ],
});
