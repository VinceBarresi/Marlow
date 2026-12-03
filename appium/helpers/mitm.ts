import http from "node:http";
import { URL } from "node:url";

const BODY_LIMIT = 2_000;

export type MitmEntry = {
  id: number;
  method: string;
  /** Pathname + search, e.g. `/api/products?q=oak`. */
  path: string;
  statusCode?: number;
  requestBody?: string;
  responseBody?: string;
  startedAt: number;
  endedAt?: number;
};

function headerValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function recordBody(
  stream: NodeJS.ReadableStream,
  write: (text: string) => void,
  contentType?: string,
) {
  if (contentType && /^(image|video|audio)\//i.test(contentType)) {
    write("(binary)");
    return;
  }
  if (contentType && /octet-stream/i.test(contentType)) {
    write("(binary)");
    return;
  }
  let size = 0;
  let text = "";
  stream.on("data", (chunk: Buffer | string) => {
    if (text.endsWith("…")) return;
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    const room = BODY_LIMIT - size;
    if (room <= 0) return;
    const slice = buf.subarray(0, room);
    size += slice.length;
    text += slice.toString("utf8");
    write(size >= BODY_LIMIT ? `${text}…` : text);
  });
}

export type MitmMatch = {
  method?: string;
  /** Substring or RegExp matched against pathname + search. */
  path?: string | RegExp;
  /** When true (default), require a finished response with status. */
  completed?: boolean;
};

export type WaitForApiOptions = {
  timeout?: number;
  /** Only match entries started at/after this timestamp (ms). */
  after?: number;
};

function matches(entry: MitmEntry, match: MitmMatch): boolean {
  if (match.method && entry.method.toUpperCase() !== match.method.toUpperCase()) {
    return false;
  }
  if (match.path !== undefined) {
    if (typeof match.path === "string") {
      if (!entry.path.includes(match.path)) return false;
    } else if (!match.path.test(entry.path)) {
      return false;
    }
  }
  if (match.completed !== false && entry.endedAt === undefined) {
    return false;
  }
  return true;
}

export class MitmProxy {
  readonly entries: MitmEntry[] = [];
  private nextId = 1;
  private server: http.Server | undefined;
  private waiters: Array<{
    match: MitmMatch;
    after: number;
    resolve: (entry: MitmEntry) => void;
    reject: (err: Error) => void;
    timer: NodeJS.Timeout;
  }> = [];

  readonly port: number;
  readonly upstream: string;

  constructor(port: number, upstream: string) {
    this.port = port;
    this.upstream = upstream;
  }

  get baseUrl(): string {
    return `http://127.0.0.1:${this.port}`;
  }

  /** Emulator → host loopback. */
  get androidBaseUrl(): string {
    return `http://10.0.2.2:${this.port}`;
  }

  clear(): void {
    this.entries.length = 0;
  }

  async start(): Promise<void> {
    if (this.server) return;

    const upstream = new URL(this.upstream);

    this.server = http.createServer((clientReq, clientRes) => {
      const entry: MitmEntry = {
        id: this.nextId++,
        method: (clientReq.method ?? "GET").toUpperCase(),
        path: clientReq.url ?? "/",
        startedAt: Date.now(),
      };
      this.entries.push(entry);
      this.notify(entry);
      recordBody(
        clientReq,
        (text) => {
          entry.requestBody = text;
        },
        headerValue(clientReq.headers["content-type"]),
      );

      const headers = { ...clientReq.headers, host: upstream.host };
      const proxyReq = http.request(
        {
          protocol: upstream.protocol,
          hostname: upstream.hostname,
          port: upstream.port || 80,
          path: clientReq.url,
          method: clientReq.method,
          headers,
        },
        (proxyRes) => {
          entry.statusCode = proxyRes.statusCode;
          entry.endedAt = Date.now();
          recordBody(
            proxyRes,
            (text) => {
              entry.responseBody = text;
            },
            headerValue(proxyRes.headers["content-type"]),
          );
          this.notify(entry);
          clientRes.writeHead(proxyRes.statusCode ?? 502, proxyRes.headers);
          proxyRes.pipe(clientRes);
        },
      );

      proxyReq.on("error", (err) => {
        entry.statusCode = 502;
        entry.endedAt = Date.now();
        this.notify(entry);
        if (!clientRes.headersSent) {
          clientRes.writeHead(502, { "content-type": "text/plain" });
        }
        clientRes.end(`mitm upstream error: ${err.message}`);
      });

      clientReq.pipe(proxyReq);
    });

    await new Promise<void>((resolve, reject) => {
      this.server!.once("error", reject);
      this.server!.listen(this.port, "0.0.0.0", () => resolve());
    });
  }

  async stop(): Promise<void> {
    for (const waiter of this.waiters.splice(0)) {
      clearTimeout(waiter.timer);
      waiter.reject(new Error("MITM proxy stopped"));
    }
    const server = this.server;
    this.server = undefined;
    if (!server) return;
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }

  waitFor(match: MitmMatch, options: WaitForApiOptions = {}): Promise<MitmEntry> {
    const timeout = options.timeout ?? 30000;
    const after = options.after ?? 0;
    const existing = this.entries.find(
      (entry) => entry.startedAt >= after && matches(entry, match),
    );
    if (existing) return Promise.resolve(existing);

    return new Promise<MitmEntry>((resolve, reject) => {
      const timer = setTimeout(() => {
        const idx = this.waiters.indexOf(waiter);
        if (idx >= 0) this.waiters.splice(idx, 1);
        const seen = this.entries
          .map((entry) => `${entry.method} ${entry.path} ${entry.statusCode ?? "pending"}`)
          .join(", ");
        reject(
          new Error(
            `MITM timeout ${timeout}ms waiting for ${match.method ?? "*"} ${String(match.path ?? "*")}. saw: ${seen || "nothing"}`,
          ),
        );
      }, timeout);
      const waiter = { match, after, resolve, reject, timer };
      this.waiters.push(waiter);
    });
  }

  private notify(entry: MitmEntry): void {
    for (let i = this.waiters.length - 1; i >= 0; i--) {
      const waiter = this.waiters[i]!;
      if (entry.startedAt < waiter.after) continue;
      if (!matches(entry, waiter.match)) continue;
      clearTimeout(waiter.timer);
      this.waiters.splice(i, 1);
      waiter.resolve(entry);
    }
  }
}

const mitmGlobal = globalThis as typeof globalThis & { __marlowMitm?: MitmProxy };

export function mitmEnabled(): boolean {
  return process.env.MARLOW_MITM !== "0";
}

export function getMitm(): MitmProxy {
  const proxy = mitmGlobal.__marlowMitm;
  if (!proxy) {
    throw new Error("MITM proxy is not running (start via WDIO before hook)");
  }
  return proxy;
}

export async function startMitm(): Promise<MitmProxy> {
  if (!mitmEnabled()) {
    throw new Error("MARLOW_MITM=0 — proxy disabled");
  }
  if (mitmGlobal.__marlowMitm) return mitmGlobal.__marlowMitm;
  const port = Number(process.env.MARLOW_MITM_PORT ?? 4010);
  const upstream = process.env.MARLOW_API_UPSTREAM ?? "http://127.0.0.1:4000";
  const proxy = new MitmProxy(port, upstream);
  await proxy.start();
  mitmGlobal.__marlowMitm = proxy;
  return proxy;
}

export async function stopMitm(): Promise<void> {
  const proxy = mitmGlobal.__marlowMitm;
  if (!proxy) return;
  mitmGlobal.__marlowMitm = undefined;
  await proxy.stop();
}

/** Wait until the app’s request through the MITM proxy completes. */
export function waitForApi(match: MitmMatch, options?: WaitForApiOptions): Promise<MitmEntry> {
  return getMitm().waitFor({ completed: true, ...match }, options);
}

/**
 * Start listening for the next matching request, then run `action`.
 * Prefer this over UI-only waits whenever the app hits the gateway.
 * When MITM is off, only runs `action` (fallback to element waits in screens).
 */
export async function withApiWait<T>(
  match: MitmMatch,
  action: () => Promise<T>,
  options?: WaitForApiOptions,
): Promise<T> {
  if (!mitmEnabled()) {
    return action();
  }
  const after = options?.after ?? Date.now();
  const pending = waitForApi(match, { ...options, after });
  const result = await action();
  await pending;
  return result;
}
