import path from "node:path";
import { fileURLToPath } from "node:url";
import { mitmEnabled, startMitm, stopMitm } from "./helpers/mitm.js";

export { mitmEnabled };

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const repoRoot = path.resolve(__dirname, "..");

export function mitmPort(): number {
  return Number(process.env.MARLOW_MITM_PORT ?? 4010);
}

/** Host URL the iOS Simulator should call (loopback → MITM or gateway). */
export function iosApiBaseUrl(): string {
  if (mitmEnabled()) return `http://127.0.0.1:${mitmPort()}`;
  return process.env.MARLOW_API_UPSTREAM ?? "http://127.0.0.1:4000";
}

/** Host URL the Android emulator should call (10.0.2.2 → host). */
export function androidApiBaseUrl(): string {
  if (mitmEnabled()) return `http://10.0.2.2:${mitmPort()}`;
  return process.env.MARLOW_ANDROID_API_BASE ?? "http://10.0.2.2:4000";
}

export const sharedHooks = {
  async before() {
    if (!mitmEnabled()) {
      console.log("MARLOW_MITM=0 — Appium will hit the gateway directly");
      return;
    }
    const proxy = await startMitm();
    console.log(`MITM proxy listening on ${proxy.baseUrl} → ${proxy.upstream}`);
  },
  async after() {
    if (!mitmEnabled()) return;
    await stopMitm();
  },
  async afterTest(
    test: { title?: string; parent?: string; file?: string },
    _context: unknown,
    result: { passed?: boolean; error?: unknown },
  ) {
    if (result.passed || !result.error) return;
    const { healEnabled } = await import("./heal/report.js");
    if (!healEnabled()) {
      if (process.env.MARLOW_HEAL === "1") {
        console.error("MARLOW_HEAL=1 but CURSOR_API_KEY is unset. Skipping suggestive heal.");
      }
      return;
    }
    console.log(`\nSuggestive heal is writing a fix for "${test.title ?? "failed test"}"…`);
    try {
      const { collectFailure, diagnoseFailure } = await import("./heal/diagnose.js");
      const report = await collectFailure(test, result.error);
      const file = await diagnoseFailure(report);
      console.log(`Suggestive heal: ${file}\n`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`Suggestive heal did not finish: ${message}`);
    }
  },
};

export const sharedConfig = {
  runner: "local" as const,
  tsConfigPath: path.join(__dirname, "tsconfig.json"),
  specs: [path.join(__dirname, "specs/**/*.ts")],
  maxInstances: 1,
  logLevel: "info" as const,
  bail: 0,
  waitforTimeout: 15000,
  connectionRetryTimeout: 180000,
  connectionRetryCount: 2,
  framework: "mocha" as const,
  reporters: ["spec"],
  mochaOpts: {
    ui: "bdd" as const,
    timeout: 180000,
  },
  ...sharedHooks,
};
