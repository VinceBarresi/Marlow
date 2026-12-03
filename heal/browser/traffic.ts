export type TrafficEntry = {
  method: string;
  path: string;
  status?: number;
  requestBody?: string;
  responseBody?: string;
};

export function capBody(body: unknown): string | undefined {
  if (body == null || body === "") return undefined;
  if (typeof body === "object" && ArrayBuffer.isView(body as ArrayBufferView)) return "(binary)";
  const text = typeof body === "string" ? body : JSON.stringify(body);
  if (!text) return undefined;
  return text.length > 2000 ? `${text.slice(0, 2000)}…` : text;
}

export function requestPath(url: string): string {
  try {
    const parsed = new URL(url, "http://localhost");
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
}

/** Keep API calls and HTTP errors. Drop Vite modules and other static assets. */
export function keepTraffic(path: string, status?: number): boolean {
  if (path.includes("/api/")) return true;
  return status != null && status >= 400;
}

export function formatApiLog(entries: TrafficEntry[]): string {
  const kept = entries.filter((entry) => keepTraffic(entry.path, entry.status)).slice(-40);
  if (kept.length === 0) return "(no requests recorded)";
  return kept
    .map((entry) => {
      const lines = [`${entry.method} ${entry.path} ${entry.status ?? "(no response)"}`];
      if (entry.requestBody) lines.push(`  request: ${entry.requestBody}`);
      if (entry.responseBody) lines.push(`  response: ${entry.responseBody}`);
      return lines.join("\n");
    })
    .join("\n");
}
