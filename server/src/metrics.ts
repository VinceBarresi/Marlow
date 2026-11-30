import type { FastifyInstance } from "fastify";
import client from "prom-client";

/** Prometheus metrics for the Marlow gateway (`GET /metrics`). */
export async function registerMetrics(app: FastifyInstance) {
  const register = new client.Registry();
  client.collectDefaultMetrics({ register, prefix: "marlow_" });

  const httpDuration = new client.Histogram({
    name: "marlow_http_request_duration_seconds",
    help: "Gateway HTTP request duration in seconds",
    labelNames: ["method", "route", "status_code"] as const,
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
    registers: [register],
  });

  const httpRequests = new client.Counter({
    name: "marlow_http_requests_total",
    help: "Gateway HTTP requests",
    labelNames: ["method", "route", "status_code"] as const,
    registers: [register],
  });

  app.addHook("onResponse", async (request, reply) => {
    const route = request.routeOptions?.url ?? request.url.split("?")[0] ?? "unknown";
    if (route === "/metrics") return;
    const labels = {
      method: request.method,
      route,
      status_code: String(reply.statusCode),
    };
    httpRequests.inc(labels);
    const seconds = reply.elapsedTime / 1000;
    if (Number.isFinite(seconds) && seconds >= 0) {
      httpDuration.observe(labels, seconds);
    }
  });

  app.get("/metrics", async (_request, reply) => {
    reply.type(register.contentType);
    return register.metrics();
  });
}
