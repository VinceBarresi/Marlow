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
  async onPrepare() {
    if (!mitmEnabled()) {
      console.log("MARLOW_MITM=0 — Appium will hit the gateway directly");
      return;
    }
    const proxy = await startMitm();
    console.log(`MITM proxy listening on ${proxy.baseUrl} → ${proxy.upstream}`);
  },
  async onComplete() {
    if (!mitmEnabled()) return;
    await stopMitm();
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
