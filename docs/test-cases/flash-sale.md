# Flash sale countdown

Shop shows an active sale banner with a live countdown.

## Preconditions

- Customer signed in
- `GET /api/sale` returns `{ active, endsAt, label }`

## Cases

### S1 — Active banner

1. Open Shop.
2. When sale is active, expect `sale-banner`, `sale-label`, and `sale-countdown`.

### S2 — Sale ended

1. When `endsAt` is in the past (or clock jumped past it).
2. Expect banner gone or `sale-ended` visible.
