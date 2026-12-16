# How Marlow is put together

The browser only talks to the shop on port 5173. Vite serves the pages and forwards `/api` to the API. The API keeps the session and either answers the call or forwards it to the catalog or orders service. Postgres holds the shop data. Redis holds sessions, carts, and a short-lived category cache.

The native iOS and Android apps bypass Vite and call the API on port 4000 with the same `datalab_session` cookie. See [ios/Marlow/ARCHITECTURE.md](ios/Marlow/ARCHITECTURE.md) and [android/Marlow/ARCHITECTURE.md](android/Marlow/ARCHITECTURE.md).

## Processes

```mermaid
flowchart LR
  browser["Browser"]
  iosApp["Marlow iOS"]
  androidApp["Marlow Android"]
  shell["Shop shell<br/>Vite :5173"]
  catalogUi["Catalog screens<br/>Vite :5174"]
  ordersUi["Order screens<br/>Vite :5175"]
  api["API<br/>Fastify :4000"]
  catalog["Catalog service<br/>Fastify :4001"]
  orders["Orders service<br/>Fastify :4002"]
  shipping["Shipping service<br/>Fastify :4004<br/>Bearer OAuth"]
  payments["Payments service<br/>Fastify :4005<br/>Bearer OAuth"]
  images["Images service<br/>Fastify :4006<br/>Bearer OAuth"]
  console["Database console<br/>Fastify :4003"]
  pg[("Postgres 16")]
  redis[("Redis 7")]
  prom["Prometheus :9090<br/>optional"]
  grafana["Grafana :3000<br/>optional"]

  browser -->|"HTML, JS, and /api"| shell
  iosApp -->|"cookie session"| api
  androidApp -->|"cookie session"| api
  shell -->|"remoteEntry.js"| catalogUi
  shell -->|"remoteEntry.js"| ordersUi
  shell -->|"proxy /api"| api
  api -->|"products and categories"| catalog
  api -->|"cart, orders, cancel"| orders
  api -->|"checkout charges then places order"| payments
  api -->|"createShipment / track<br/>Bearer client_credentials"| shipping
  api -->|"product image bytes<br/>Bearer upload"| images
  api --> pg
  api --> redis
  catalog --> pg
  catalog --> redis
  orders --> pg
  orders --> redis
  shipping --> pg
  payments --> pg
  images --> pg
  console --> pg
  console --> redis
  prom -->|"scrape /metrics"| api
  grafana --> prom
```

Optional local metrics: `npm run observability:up` (Prometheus + Grafana OSS). See [observability/README.md](observability/README.md).

The catalog and orders screens are separate Vite apps. Module federation loads their `remoteEntry.js` into the shell. React and React Router are shared, so those screens render inside the shell's page. Their `fetch("/api/...")` calls still go to port 5173, because that is the page origin. The proxies in the catalog and orders Vite configs matter when those apps are opened directly.

The database console is not behind the shop. Open it at `http://127.0.0.1:4003`. It signs in on its own and stores `datalab_db_session` in Redis.

## One API call

A cart read shows the whole path. The cookie never leaves the shop origin. Vite copies the request to the API, the API checks the session, and the orders service reads the cart.

```mermaid
sequenceDiagram
  participant Browser
  participant Vite as Vite :5173
  participant API as API :4000
  participant Redis
  participant Orders as Orders :4002

  Browser->>Vite: GET /api/cart<br/>Cookie datalab_session
  Vite->>API: GET /api/cart
  API->>Redis: GET session:sid
  API->>Orders: GET /cart<br/>x-datalab-user, x-datalab-role
  Orders->>Redis: GET cart for that user
  Orders-->>API: JSON
  API-->>Vite: JSON
  Vite-->>Browser: JSON
```

`api()` in each frontend calls `fetch` with `credentials: "include"`. A JSON body is sent as `application/json`. A resume upload skips that helper and posts `FormData`, so the browser sets the multipart boundary.

Login writes `session:<sid>` in Redis and sets the `datalab_session` cookie. Later calls on the API read that record. Calls forwarded to catalog or orders also send `x-datalab-user` and `x-datalab-role`. The orders proxy adds `x-datalab-email`.

## Who answers `/api`

| Path                                                                                     | Answered by                                | Stored in                                                                                        |
| ---------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `/api/login`, `/api/logout`, `/api/me`                                                   | API                                        | Redis session                                                                                    |
| `/api/customers`                                                                         | API                                        | Postgres `users`, `orders`                                                                       |
| `/api/customers/:id`                                                                     | API (+ payments list for staff)            | Customer profile, orders, tokenized cards (brand/last4 only)                                     |
| `/api/products`, `/api/categories`                                                       | Catalog service, through the API           | Postgres `products`. Category counts cached in Redis for 60 seconds                              |
| `/api/images/:id`, `/api/products/:sku/image`                                            | API → images (Bearer on upload)            | Postgres `product_images`; bytes on disk under `services/images/data`                            |
| `/api/inventory`                                                                         | API                                        | Postgres `inventory` (warehouse)                                                                 |
| `/api/locations`                                                                         | API                                        | Postgres `locations` (address, hours, and `note`), `location_inventory`                          |
| `/api/jobs`, `/api/applications`                                                         | API                                        | Postgres `jobs`, `applications`. Resume files on disk under `server/uploads/resumes`             |
| `/api/guides`                                                                            | API                                        | Postgres `shop_guides` (gift message, returns, shipping, pickup)                                 |
| `/api/assistant`                                                                         | API, then Ollama                           | Reads `products`, `inventory`, the signed-in customer's `orders`, store notes, and `shop_guides` |
| `/api/cart`                                                                              | Orders service, through the API            | Cart in Redis                                                                                    |
| `/api/checkout`                                                                          | API → payments (Bearer) then orders        | PaymentIntent on `:4005`; order written only after `succeeded`                                   |
| `/api/payment-methods`                                                                   | API → payments (Bearer)                    | Tokenized cards (`pm_…`); brand/last4 only in responses                                          |
| `/api/orders`, `/api/orders/:number/cancel`                                              | Orders service, through the API            | Postgres `orders`                                                                                |
| `/api/orders/:number/pick`, `ship`, `out-for-delivery`, `deliver`, `tracking`, `collect` | API (ship/track call shipping with Bearer) | Postgres `orders`; shipping writes `shipments`, `tracking_events`                                |
| `/api/shipping/access-token`, `/api/tracking/:trackingNumber`                            | API → shipping (Bearer)                    | Cookie session mints user token; tracking uses Bearer on `:4004`                                 |

Checkout requires a saved `paymentMethodId` or new card fields. The API confirms a PaymentIntent for the cart total, then places the order. Shipped orders reserve warehouse `inventory`; pickup copies the store address, charges no shipping, and decrements `location_inventory`.

## What each store is for

```mermaid
flowchart TB
  subgraph postgres ["Postgres"]
    users["users"]
    products["products"]
    warehouse["inventory"]
    stores["locations, notes, location_inventory"]
    guides["shop_guides"]
    orders["orders, lines, events, shipments"]
    payments["payment_methods, payment_intents"]
    images["product_images"]
    jobs["jobs and applications"]
  end
  subgraph redis ["Redis"]
    sessions["session:sid and db-session:sid"]
    carts["cart for each user"]
    cache["category cache and cache:version"]
  end
```

Placing or cancelling an order increments `cache:version`, which drops the cached category counts on the next read.

## Shop assistant

`/assistant` and `/help` are web-shell pages. iOS and Android do not include them. `POST /api/assistant` is retrieval-augmented generation: a local Ollama model writes the reply from text retrieved for this question. The gift-message limit is not in the prompt. It is the gift-message article.

The corpus is shop prose. `locations.note` is the paragraph on each store page (parking, the pickup counter, closed days). `shop_guides` holds the four policies shown on `/help`. Price, stock, and orders stay in their own tables and are not part of that corpus.

```mermaid
sequenceDiagram
  participant Browser
  participant API as API :4000
  participant Redis
  participant PG as Postgres
  participant Ollama

  Browser->>API: POST /api/assistant
  API->>Redis: GET session
  API->>Ollama: chat, with tools
  Ollama-->>API: search_shop
  API->>PG: full-text rank of notes and guides
  PG-->>API: up to four passages
  API->>Ollama: those passages as a tool result
  Ollama-->>API: reply written from the passages
  API-->>Browser: assistant message
```

`search_shop` is the retriever. Postgres English full-text search (`plainto_tsquery`, then `ts_rank`) runs over each store note and each help article. Hyphens in the question become spaces, so "gift-message" matches "gift message". The passages come back as a tool result, which is the augmentation. Ollama (`llama3.2` unless `OLLAMA_MODEL` is set) then generates the reply. The same loop can call `lookup_product` or `order_status` instead. Those are fixed `SELECT`s. Order lookup is limited to the signed-in customer. The model may take up to four tool rounds.

The LangGraph concierge in `services/agent` does not run this loop and does not read the notes or the guides. `npm run assistant:eval` scores `runAssistant` in LangSmith. One example asks about Marlow Highland in Marfa and expects that store's note: park on Highland Avenue, closed Tuesday and Wednesday, pickup at the desk.
