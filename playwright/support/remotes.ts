import type { Page } from "@playwright/test";

/** Cold Vite compiles the remotes after the load event. */
export function waitForRemotes(page: Page) {
  return page.waitForFunction(
    () => (globalThis as { marlowRemotesReady?: boolean }).marlowRemotesReady === true,
    undefined,
    { timeout: 30_000 },
  );
}
