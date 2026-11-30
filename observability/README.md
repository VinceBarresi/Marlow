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

Open the **Marlow gateway** dashboard in Grafana (folder Marlow).

Stop:

```bash
npm run observability:down
```

## What is scraped

Prometheus polls `host.docker.internal:4000/metrics` every 15s. The gateway exposes:

- Node defaults (`marlow_process_*`, `marlow_nodejs_*`)
- `marlow_http_requests_total{method,route,status_code}`
- `marlow_http_request_duration_seconds_*` (histogram)

## Notes

- If Prometheus shows the target as down, confirm the API is listening and reachable from Docker (`LISTEN_HOST=0.0.0.0` if needed on Linux).
- This stack is optional; CI and `npm run dev` do not start it by default.
