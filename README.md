# Marlow

Local retail shop for practicing test automation across the stack. Postgres and Redis run in Docker. The shop shell and the product and order screens are separate frontends (Vite + Module Federation). The API, catalog, orders, shipping, payments, images, and database console are separate Fastify services. There are also native customer apps for iOS (SwiftUI) and Android (Jetpack Compose).

**Test layers**

| Layer            | Tools                   | What it covers                                                                                                              |
| ---------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Mock component   | Jest + Testing Library  | Page/components with a mocked API (`*.test.tsx`); also server/web unit tests                                                |
| API              | Cypress + Playwright    | HTTP status/body against the live gateway (`cypress/tests/api`, `playwright/api`); Postman/Newman in [`postman/`](postman/) |
| Browser e2e      | Cypress + Playwright    | Live flows under `e2e/`                                                                                                     |
| Mock UI          | Cypress + Playwright    | Browser UI with mocked API under `e2e/mock-ui/` (`cy.intercept` / `page.route`)                                             |
| Playwright BDD   | Cucumber                | Declarative Gherkin for the same shop and API journeys (`playwright/bdd/`). `npm run playwright:bdd`                        |
| iOS e2e          | Appium + WebDriverIO    | Simulator flows for `ios/Marlow` (`appium/`)                                                                                |
| iOS XCUITest     | XCTest                  | Native Simulator tests in `ios/Marlow/MarlowUITests` (`npm run xcuitest`)                                                   |
| Android e2e      | Appium + WebDriverIO    | Emulator flows for `android/Marlow` (shared `appium/` specs)                                                                |
| Android Espresso | Espresso + Compose test | Emulator UI tests in `android/Marlow/app/src/androidTest` (`npm run espresso`)                                              |

Cypress and Playwright mirror each other for API and e2e so you can compare frameworks on the same product.

## Run it

From this directory:

```bash
npm run dev
```

That starts Postgres, Redis, and all seven apps. The first time the database has no tables, it creates them and loads the shop. Later runs leave the data in place. Ctrl+C stops the apps and leaves Postgres and Redis running.

Open the shop at [http://localhost:5173](http://localhost:5173). Use `localhost`, not `127.0.0.1`.

**Observability (optional)** — Prometheus + Grafana OSS scrape the gateway at `/metrics`:

```bash
npm run observability:up
```

Grafana: [http://localhost:3000](http://localhost:3000) (`admin` / `datalab`). Details: [observability/README.md](observability/README.md).

**Shop assistant (RAG)** — signed-in customers open **Assistant** (`/assistant`) and **Help** (`/help`). RAG means Ollama writes the reply from passages Postgres retrieves: store notes and the help articles, plus exact lookups for price, stock, and that customer's orders. The gift-message limit lives in the help article, not in the prompt. iOS and Android do not include these pages. The loop is in [ARCHITECTURE.md](ARCHITECTURE.md). Route details: [server/README.md](server/README.md).

**LangChain (optional, self-hosted)** — a LangGraph concierge runs beside the shop for Agent Studio. It has no catalog or order tools. Threads for that server go in a `langgraph` Postgres database and Redis database 1. LangSmith stores the eval datasets and scores. The eval scripts read `LANGSMITH_API_KEY` from `.env`.

```bash
npm run langchain:run
npm run assistant:eval
```

`langchain:run` is the hot-reload concierge at [http://127.0.0.1:2024](http://127.0.0.1:2024). `assistant:eval` scores the shop assistant against the LangSmith dataset `marlow assistant`. `npm run langchain:up` builds the standalone image and serves it at [http://127.0.0.1:8123](http://127.0.0.1:8123). The image checks `LANGGRAPH_CLOUD_LICENSE_KEY` when it starts. Ollama must already be running on the host. Details: [services/agent/README.md](services/agent/README.md).

Store maps use the Google Maps JavaScript API when `VITE_GOOGLE_MAPS_API_KEY` is set in `web/.env`. Copy `web/.env.example`. Without a key, the list still shows every store on one map and each store page embeds a Google map.

### One piece at a time

1. Start Postgres and Redis.

   ```bash
   docker compose up -d
   ```

2. Create the tables.

   ```bash
   docker compose exec -T postgres psql -U datalab -d datalab -v ON_ERROR_STOP=1 -f - < server/sql/001_schema.sql
   docker compose exec -T postgres psql -U datalab -d datalab -v ON_ERROR_STOP=1 -f - < server/sql/002_tracking.sql
   docker compose exec -T postgres psql -U datalab -d datalab -v ON_ERROR_STOP=1 -f - < server/sql/004_locations.sql
   docker compose exec -T postgres psql -U datalab -d datalab -v ON_ERROR_STOP=1 -f - < server/sql/005_careers.sql
   docker compose exec -T postgres psql -U datalab -d datalab -v ON_ERROR_STOP=1 -f - < server/sql/006_payments.sql
   docker compose exec -T postgres psql -U datalab -d datalab -v ON_ERROR_STOP=1 -f - < server/sql/007_commerce_features.sql
   docker compose exec -T postgres psql -U datalab -d datalab -v ON_ERROR_STOP=1 -f - < server/sql/008_runner_customers.sql
   docker compose exec -T postgres psql -U datalab -d datalab -v ON_ERROR_STOP=1 -f - < server/sql/009_product_images.sql
   docker compose exec -T postgres psql -U datalab -d datalab -v ON_ERROR_STOP=1 -f - < server/sql/010_shop_features.sql
   docker compose exec -T postgres psql -U datalab -d datalab -v ON_ERROR_STOP=1 -f - < server/sql/011_shop_copy.sql
   ```

   | Migration                   | Adds                                                                              |
   | --------------------------- | --------------------------------------------------------------------------------- |
   | `001_schema.sql`            | Core shop: `users`, `products`, `inventory`, `orders`, lines/events, etc.         |
   | `002_tracking.sql`          | Shipping: `shipments`, `tracking_events`                                          |
   | `004_locations.sql`         | Stores: `locations`, `location_inventory`                                         |
   | `005_careers.sql`           | Hiring: `jobs`, `applications`                                                    |
   | `006_payments.sql`          | Payments: `payment_methods`, `payment_intents`; payment columns on `orders`       |
   | `007_commerce_features.sql` | Gift message on `orders`                                                          |
   | `008_runner_customers.sql`  | Cypress, Playwright, and Appium runner customers                                  |
   | `009_product_images.sql`    | Product photos: `product_images`                                                  |
   | `010_shop_features.sql`     | Returns, promo codes, reviews, saved addresses, stock alerts, and account notices |
   | `011_shop_copy.sql`         | Store notes on `locations`, and help articles in `shop_guides`                    |

3. Load the catalog, customers, and orders. This replaces the current shop data.

   ```bash
   node server/scripts/seed.mjs | docker compose exec -T postgres psql -U datalab -d datalab -v ON_ERROR_STOP=1 -q
   ```

   If the database was already seeded before the admin account existed, add that account without reloading the shop:

   ```bash
   docker compose exec -T postgres psql -U datalab -d datalab -v ON_ERROR_STOP=1 -f - < server/sql/003_admin.sql
   ```

4. Install and start each app in its own terminal. Run these commands in that directory, not in the repo root.

   ```bash
   npm install
   npm run dev
   ```

   The directories are `server`, `services/catalog`, `services/orders`, `services/shipping`, `services/payments`, `services/images`, `services/db`, `web`, `frontends/catalog`, and `frontends/orders`.

   If `npm install` stops on the esbuild postinstall script, approve it and install again:

   ```bash
   npm install-scripts approve esbuild
   npm install
   ```

## Processes

| Directory           | What it serves                                                                                    | URL                                            |
| ------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `server`            | Sign-in, inventory, pick, ship, and tracking. Forwards catalog and order calls to those services. | [http://127.0.0.1:4000](http://127.0.0.1:4000) |
| `services/catalog`  | Products and categories                                                                           | [http://127.0.0.1:4001](http://127.0.0.1:4001) |
| `services/orders`   | Cart, checkout, order history, and cancel                                                         | [http://127.0.0.1:4002](http://127.0.0.1:4002) |
| `services/shipping` | Carrier shipments and tracking (OAuth2 Bearer; mock FedEx-shaped)                                 | [http://127.0.0.1:4004](http://127.0.0.1:4004) |
| `services/payments` | Stripe-style PaymentMethods / PaymentIntents (OAuth2 Bearer; sandbox test cards)                  | [http://127.0.0.1:4005](http://127.0.0.1:4005) |
| `services/images`   | Product images on disk (OAuth2 Bearer upload; public GET bytes)                                   | [http://127.0.0.1:4006](http://127.0.0.1:4006) |
| `services/db`       | Database console                                                                                  | [http://127.0.0.1:4003](http://127.0.0.1:4003) |
| `web`               | Shop shell                                                                                        | [http://localhost:5173](http://localhost:5173) |
| `frontends/catalog` | Product grid and product page, loaded by the shell                                                | [http://localhost:5174](http://localhost:5174) |
| `frontends/orders`  | Cart, checkout, and order pages, loaded by the shell                                              | [http://localhost:5175](http://localhost:5175) |

API docs are at [http://127.0.0.1:4000/docs](http://127.0.0.1:4000/docs). The shop proxies `/api` to the main API, so the session cookie stays on the shop origin.

Shipping is a separate service with **Bearer** auth (`POST /oauth/token`). The gateway uses a service token for staff ship/track, and web/iOS/Android can mint a user tracking token via `POST /api/shipping/access-token` then call `GET /api/tracking/:trackingNumber` with `Authorization: Bearer …`. See [`services/shipping/README.md`](services/shipping/README.md).

Payments is the same pattern on `:4005`: the API mints a service Bearer token and proxies `/api/payment-methods` plus card-charged `/api/checkout`. PAN/CVC never leave the payments service; Marlow stores `pm_…` / `pi_…` ids and last4/brand. See [`services/payments/README.md`](services/payments/README.md).

Images on `:4006` stores product files under `services/images/data` and seeds SVG placeholders per SKU. The shop loads them via same-origin `/api/images/:id`; staff can replace an image with `POST /api/products/:sku/image`. See [`services/images/README.md`](services/images/README.md).

Customers can save ship-to addresses, apply a promo code at checkout (`WELCOME10`, `SAVE5`, `EXPIRED`, `STAFF20`, `ONCE`), review a product they bought, and ask to be notified when an out-of-stock item is received. A delivered order can be returned; staff approval refunds the payment. Notices show on Account.

How the processes, screens, and data fit together is in [ARCHITECTURE.md](ARCHITECTURE.md).

## Mobile

Native customer apps (login, shop, cart, checkout, orders, account) talk straight to the API on `:4000` with the same session cookie as web. Shared Appium specs live in [`appium/`](appium/). Native iOS UI tests live in [`ios/Marlow/MarlowUITests`](ios/Marlow/MarlowUITests) and run with `npm run xcuitest`. Native Android UI tests live in [`android/Marlow/app/src/androidTest`](android/Marlow/app/src/androidTest) and run with `npm run espresso`.

| Platform | App                                        | Dev                       | API host (local)        | Appium                   |
| -------- | ------------------------------------------ | ------------------------- | ----------------------- | ------------------------ |
| iOS      | [`ios/Marlow`](ios/Marlow) SwiftUI         | Xcode Simulator           | `http://127.0.0.1:4000` | `npm run appium:ios`     |
| Android  | [`android/Marlow`](android/Marlow) Compose | Android Studio / emulator | `http://10.0.2.2:4000`  | `npm run appium:android` |

See [ios/Marlow/README.md](ios/Marlow/README.md), [ios/Marlow/ARCHITECTURE.md](ios/Marlow/ARCHITECTURE.md), [android/Marlow/README.md](android/Marlow/README.md), [android/Marlow/ARCHITECTURE.md](android/Marlow/ARCHITECTURE.md), and [appium/README.md](appium/README.md).

## Tools

Each app has its own README with the libraries it uses. These are shared:

| Tool              | Where                      | Role                                                                                     |
| ----------------- | -------------------------- | ---------------------------------------------------------------------------------------- |
| Docker Compose    | this directory             | Runs Postgres 16 and Redis 7                                                             |
| Vite              | `web`, `frontends/*`       | Dev server and production build                                                          |
| Module Federation | `web`, `frontends/*`       | The shell loads the catalog and orders screens at runtime                                |
| React             | `web`, `frontends/*`       | UI                                                                                       |
| React Router      | `web`, `frontends/*`       | Routes in the shell and in the loaded screens                                            |
| Fastify           | `server`, `services/*`     | HTTP                                                                                     |
| tsx               | `server`, `services/*`     | Runs TypeScript and restarts the process when a file changes                             |
| node-postgres     | `server`, `services/*`     | Postgres client (`pg`)                                                                   |
| ioredis           | `server`, `services/*`     | Redis client                                                                             |
| TypeScript        | every app                  | Types. Vite and tsx both transform it with esbuild                                       |
| ESLint            | this directory             | Lint, including React and TypeScript rules                                               |
| Prettier          | this directory             | Format TypeScript, JavaScript, and Markdown                                              |
| SwiftFormat       | `ios/`                     | Format Swift. `npm run format:ios`                                                       |
| ktlint            | `android/`                 | Format Kotlin. `npm run format:android`                                                  |
| Jest              | this directory             | Unit tests for each page. `npm test` renders the page with a mocked API                  |
| Cypress           | this directory             | API tests in `cypress/tests/api` and browser tests in `cypress/tests/e2e`                |
| Playwright        | this directory             | API + browser tests in `playwright/`. Local: `playwright` / `playwright:ui`              |
| Playwright BDD    | `playwright/bdd/`          | Declarative Cucumber features for the same journeys. `npm run playwright:bdd`            |
| Appium / WDIO     | `appium/`                  | iOS + Android UI tests (`ios/Marlow`, `android/Marlow`). `appium:ios` / `appium:android` |
| XCUITest          | `ios/Marlow/MarlowUITests` | Native Simulator UI tests for the iOS app. `npm run xcuitest`                            |
| Espresso          | `android/Marlow`           | Native emulator UI tests for the Android app. `npm run espresso`                         |
| LangGraph         | `services/agent/`          | Concierge for Agent Studio. `langchain:run` / `langchain:up`                             |
| Shop assistant    | `server/`, `web/`          | RAG on `/assistant` and `/help`. Store notes and `shop_guides`. `assistant:eval`         |

## Logins

| Role                 | Email                                    | Password |
| -------------------- | ---------------------------------------- | -------- |
| Customer (demo UI)   | customer@marlow.test                     | datalab  |
| Cypress API / e2e    | cypress-api@ / cypress-e2e@marlow.test   | datalab  |
| Playwright shards    | playwright-1@ / playwright-2@marlow.test | datalab  |
| Appium iOS / Android | ios@ / android@marlow.test               | datalab  |
| Staff                | staff@marlow.test                        | datalab  |
| Admin                | admin@marlow.test                        | datalab  |

The customer is Mina Adler. The staff user is Jordan Walsh. The admin is Avery Chen.

A customer sees only their own orders. Staff can see every order, pick, ship, and update tracking.

On the database console, staff can run read-only queries. The admin can also insert, update, and delete. Customers can sign in, but cannot query. Schema changes such as `DROP` and `ALTER` are refused for every role.

## Tests

**Jest (mock component)** — `npm run test:unit` runs every unit test: Jest page tests, then pricing and query tests in `server`, then the money formatting test in `web`. Each page has a sample next to it (for example `web/src/pages/Login.test.tsx`). The sample mocks `api`, renders the page, and checks a test id. Browser network stubs are **mock UI** (`cy.intercept` / `page.route` under `e2e/mock-ui/`), not Jest. Copy that sample when you add a case.

**Cypress** — `npm run cypress:api` / `npm run cypress:e2e`, or `npm run cypress` to open the runner. Specs live under `cypress/tests/`.

**Playwright** — `npm run playwright` / `npm run playwright:api` / `npm run playwright:ui`. Specs live under `playwright/`.

**Playwright BDD** — Cucumber features in `playwright/bdd/features` cover the same shop, mock UI, and API journeys as the Playwright specs. A scenario says what the customer or staff member gets, not the clicks, routes, status codes, or fixture ids. Those stay in the step definitions ([Writing better Gherkin](https://cucumber.io/docs/bdd/better-gherkin/)). The agent follows [`.cursor/skills/gherkin-author/SKILL.md`](.cursor/skills/gherkin-author/SKILL.md). `npm run playwright:bdd` generates Playwright tests with `bddgen` and runs the `bdd` and `bdd-api` projects one after the other, because they share one customer cart. The generated files under `playwright/bdd/.features-gen` are not source. The Playwright API catalog is not duplicated.

**Postman / Newman** — import [`postman/`](postman/) or run `npm run postman:newman` against a live API. See [postman/README.md](postman/README.md).

**Appium + WDIO** — with the API up, `npm run appium:ios` (Xcode Simulator) or `npm run appium:android` (Android emulator/`adb`) runs shared specs from `appium/`. A reverse-proxy MITM (`MARLOW_MITM`, default on) records gateway traffic so screens wait on APIs (`waitForApi` / `withApiWait`) instead of UI alone. See [appium/README.md](appium/README.md) and [android/Marlow/README.md](android/Marlow/README.md).

**XCUITest** — with the API already running, `npm run xcuitest` launches the iOS app on the Simulator and runs `MarlowUITests`. It signs in as the demo customer (`customer@marlow.test`) and covers the shop, cart, checkout form, wishlist, orders, account, and sign-out. It does not use the Appium MITM proxy. See [ios/Marlow/README.md](ios/Marlow/README.md).

**Espresso** — with the API already running and an emulator online, `npm run espresso` installs the debug app and runs the instrumentation tests. The emulator reaches the host API at `http://10.0.2.2:4000`. The suite signs in as the demo customer (`customer@marlow.test`) and covers the shop, cart, checkout form, wishlist, orders, account, and sign-out. It does not use the Appium MITM proxy. See [android/Marlow/README.md](android/Marlow/README.md).

**Browser self-heal** — when Cypress or Playwright fails, `npm run heal:browser` reads the screen and the network log from `heal/failures/`, edits the failing spec or its page object, runs Prettier and ESLint on that edit, and reruns those specs. It opens a pull request only when `MARLOW_HEAL_PR=1` and the rerun passes. In CI, the Browser self-heal workflow does that for a pull request labeled `self-heal`, or when the workflow is dispatched, after Cypress or Playwright fails. It needs `CURSOR_API_KEY`. The agent leaves element timeouts at the framework default, does not edit the shop, the API, or the native apps, and keeps a stubbed response body only under `e2e/mock-ui/`. Rules: [`.cursor/rules/browser-self-heal.mdc`](.cursor/rules/browser-self-heal.mdc).

**Suggestive heal** — when an iOS or Android spec fails and `CURSOR_API_KEY` is set, the Appium runner writes a cause and a fix to `appium/heal/proposals/`. It does not edit the app or the suite, and it does not open a pull request. `MARLOW_HEAL=0` skips it. See [appium/README.md](appium/README.md).

**Manual QA** — checklists live in [`docs/test-cases/`](docs/test-cases/). Each case names the `data-testid` or accessibility id to use, and which layer (API, browser, mock UI, iOS, Android) can automate it.

| Checklist                                                | Covers                                             |
| -------------------------------------------------------- | -------------------------------------------------- |
| [wishlist.md](docs/test-cases/wishlist.md)               | Save and remove                                    |
| [flash-sale.md](docs/test-cases/flash-sale.md)           | Shop sale banner                                   |
| [gift-receipt.md](docs/test-cases/gift-receipt.md)       | Gift message and receipt download                  |
| [promo-codes.md](docs/test-cases/promo-codes.md)         | `WELCOME10`, `SAVE5`, `EXPIRED`, `STAFF20`, `ONCE` |
| [reviews.md](docs/test-cases/reviews.md)                 | Purchase-gated reviews and staff hide              |
| [stock-alerts.md](docs/test-cases/stock-alerts.md)       | Notify me, then staff receive                      |
| [returns.md](docs/test-cases/returns.md)                 | Request, approve (refund), deny                    |
| [saved-addresses.md](docs/test-cases/saved-addresses.md) | Account book and checkout picker                   |

A push to GitHub runs unit tests, Cypress, and Playwright only when the shop or API changes (`server`, `services`, `web`, `frontends`, or the test harness). A docs-only push skips them. Prettier and ESLint run only when a TypeScript file changes (`.ts`, `.tsx`, `.mts`, `.cts`). SwiftFormat runs when an iOS Swift file changes, and ktlint runs when an Android Kotlin file changes. The Cypress and Playwright checks start the shop, then run tests in Docker workers (Cypress splits API vs e2e specs; Playwright uses `--shard` — no Cypress Cloud).

Locally, with Docker available:

```bash
npm run cypress:docker
npm run playwright:docker
```

Each script starts the shop via `scripts/e2e-up.sh` if needed, then runs parallel containers against `host.docker.internal:5173`.

## Lint and format

From this directory:

```bash
npm run lint
npm run format
npm run format:ios
npm run format:android
```

Prettier and ESLint cover the TypeScript in this repo. SwiftFormat 0.64.7 formats `ios/` (`.swiftformat`). ktlint 1.5.0 formats `android/` (`.editorconfig`, 2-space indent). `npm run format:ios:check` and `npm run format:android:check` fail when a file would change.
