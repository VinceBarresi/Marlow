# Marlow observability (Prometheus + Grafana OSS)

Free, local metrics for the gateway. No Datadog account required.

## Start

With the shop API running (`npm run dev` or at least the gateway on `:4000`):

```bash
npm run observability:up
```

| UI          | URL                                                            | Login                                          |
| ----------- | -------------------------------------------------------------- | ---------------------------------------------- |
| Grafana     | [http://localhost:3000](http://localhost:3000)                 | `admin` / `datalab` (anonymous Viewer also on) |
| Prometheus  | [http://localhost:9090](http://localhost:9090)                 | —                                              |
| Raw metrics | [http://127.0.0.1:4000/metrics](http://127.0.0.1:4000/metrics) | —                                              |

Stop:

```bash
npm run observability:down
```

## Grafana

Grafana is the charts UI on top of Prometheus. Prefer it for browsing traffic; use Prometheus when you want one-off PromQL.

### Open the dashboard

1. Go to [http://localhost:3000](http://localhost:3000). Anonymous **Viewer** works without login; for edits use `admin` / `datalab`.
2. Left menu → **Dashboards** → folder **Marlow** → **Marlow gateway**  
   Direct link: [http://localhost:3000/d/marlow-gateway/marlow-gateway](http://localhost:3000/d/marlow-gateway/marlow-gateway)

### What the panels show

| Panel             | Meaning                                                     |
| ----------------- | ----------------------------------------------------------- |
| Request rate      | Gateway requests per second (`rate` over 1m)                |
| Latency           | p50 and p95 request duration                                |
| Requests by route | Per-route / status_code rate (login, checkout, wishlist, …) |

### Day-to-day usage

1. Set the time range (top right) to **Last 15 minutes** (default) or **Last 5 minutes** while generating traffic.
2. Turn on auto-refresh (e.g. **10s**) so panels update without reloading.
3. Run API tests or hit the shop, wait ~15s for Prometheus to scrape, then watch the panels fill in.
4. Click a series in the legend to isolate one route/status; click again to restore.
5. Hover a point for exact values; drag on a chart to zoom the time range.

### Explore (ad-hoc queries)

**Explore** (compass icon) → datasource **Prometheus** → paste any PromQL from below → **Run query**. Use this to try a query before adding it to the dashboard.

### Editing the dashboard

- In the UI: pencil on a panel → **Edit** (admin login). Good for experiments.
- To keep changes in git, update `observability/grafana/dashboards/marlow-gateway.json` (file-provisioned into the Marlow folder every 30s). UI-only edits may not survive a clean Grafana volume.

## What is scraped

Prometheus polls `host.docker.internal:4000/metrics` every 15s. The gateway exposes:

- Node defaults (`marlow_process_*`, `marlow_nodejs_*`)
- `marlow_http_requests_total{method,route,status_code}`
- `marlow_http_request_duration_seconds_*` (histogram)

## Prometheus queries

1. Open [http://localhost:9090](http://localhost:9090) → **Status → Targets** and confirm `marlow-gateway` is **UP**.
2. Go to **Graph**, paste a query, **Execute**. Use **Graph** for time series or **Table** for latest values.

| Goal                               | PromQL                                                                                         |
| ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| Request rate (all)                 | `sum(rate(marlow_http_requests_total[1m]))`                                                    |
| Rate by route + status             | `sum by (route, status_code) (rate(marlow_http_requests_total[5m]))`                           |
| Rate for one route                 | `sum by (status_code) (rate(marlow_http_requests_total{route="/api/checkout"}[5m]))`           |
| p50 latency                        | `histogram_quantile(0.50, sum(rate(marlow_http_request_duration_seconds_bucket[5m])) by (le))` |
| p95 latency                        | `histogram_quantile(0.95, sum(rate(marlow_http_request_duration_seconds_bucket[5m])) by (le))` |
| Raw counters (since process start) | `marlow_http_requests_total`                                                                   |
| Process RSS                        | `marlow_process_resident_memory_bytes`                                                         |

Generate traffic with `npm run playwright:api` or `npm run cypress:api`, then wait ~15s for the next scrape.

## Notes

- If Prometheus shows the target as down, confirm the API is listening and reachable from Docker (`LISTEN_HOST=0.0.0.0` if needed on Linux).
- This stack is optional; CI and `npm run dev` do not start it by default.
