# API

Sign-in, locations, careers, inventory, and the staff actions for pick, ship, and tracking. Catalog and order calls are forwarded to those services. Listens on [http://127.0.0.1:4000](http://127.0.0.1:4000). API docs are at [http://127.0.0.1:4000/docs](http://127.0.0.1:4000/docs).

Postgres and Redis must already be running. From this directory:

```bash
npm install
npm run dev
```

`npm test` runs the unit tests.

## Shop assistant

`POST /api/assistant` answers a signed-in customer. The web pages are `/assistant` and `/help`. This is the retrieval-augmented generation path. How the processes connect: [ARCHITECTURE.md](../ARCHITECTURE.md).

Ollama may call five read-only tools:

| Tool             | Reads                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------- |
| `lookup_product` | Price and available count (`on_hand - reserved`) for a name or SKU                             |
| `order_status`   | One order, by number, that belongs to the signed-in customer                                   |
| `list_orders`    | Up to 20 of that customer's orders, optionally one status such as `delivered`                  |
| `nearest_store`  | The three stores closest to an address, after the address is located                           |
| `search_shop`    | Store notes (`locations.note`) and help articles (`shop_guides`), ranked by Postgres full-text |

`GET /api/guides` is the Help page. The articles are the gift message (200 characters), returns, shipping, and pickup. `search_shop` returns up to four of those passages, or store notes, and Ollama answers from that text. The gift-message limit is not in the system prompt.

Live replies on `/api/assistant` and `/api/admin/assistant` are traced in LangSmith when `LANGSMITH_TRACING=true` and `LANGSMITH_API_KEY` are set. `npm run dev` loads the repo `.env` when that file is present. Each reply is a chain span, and each tool call is a child span tagged with the signed-in user.

`npm run assistant:eval` from the repo root reseeds the local `datalab` database, then writes any missing examples into the LangSmith dataset `marlow assistant` and scores the replies. The reseed replaces products, orders, and accounts in that database and restores store notes. It refuses any other database name. After the run it prints a drop when `gift_limit`, `delivered_orders`, or `nearest_store` falls below the previous experiment. That set includes delivered orders and the closest store to 603 W 8th St, Austin. `npm run admin-assistant:eval` does the same for `marlow admin assistant`: adding a product with no details, a bath mat at $60, and a bare mat. Postgres and Ollama must be running. Apply `server/sql/011_shop_copy.sql` first so the notes and articles exist. The admin eval refuses product inserts. How the shop eval sits next to the LangGraph concierge: [services/agent/README.md](../services/agent/README.md).

## Tools

- **Fastify** is the HTTP server.
- **@fastify/cookie** stores the `datalab_session` cookie. The session itself is a record in Redis.
- **@fastify/multipart** accepts resume uploads on job applications.
- **@fastify/swagger** and **@fastify/swagger-ui** serve the OpenAPI document in `openapi.json`.
- **node-postgres** (`pg`) talks to Postgres. **ioredis** talks to Redis.
- **tsx** runs the TypeScript source and restarts it when a file changes. `npm run dev` is `tsx watch`.
- **TypeScript** checks the source. tsx transforms it with esbuild.
- Tests use Node's built-in test runner, started through tsx.
