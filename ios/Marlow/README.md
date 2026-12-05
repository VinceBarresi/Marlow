# Marlow iOS

Native SwiftUI customer app for the Marlow shop. Talks to the existing API at `http://127.0.0.1:4000` with the `datalab_session` cookie. Android twin: [`android/Marlow`](../../android/Marlow).

How the app, API client, screens, and tests fit together: [ARCHITECTURE.md](ARCHITECTURE.md).

## Prerequisites

- Xcode 15+ (iOS 17 SDK)
- Marlow API running locally (`npm run dev` from the repo root, or at least Postgres, Redis, API, catalog, and orders)

## Run

1. Start the backend from the repo root:

   ```bash
   npm run dev
   ```

2. Open the project:

   ```bash
   open ios/Marlow/Marlow.xcodeproj
   ```

3. Select an iPhone Simulator and press Run.

Default login fields use the seeded customer:

- Email: `customer@marlow.test`
- Password: `datalab`

## Configuration

`AppConfig.apiBaseURL` defaults to `http://127.0.0.1:4000` (Simulator loopback). Override with the `MARLOW_API_BASE` environment variable in the Xcode scheme for a physical device (use your Mac’s LAN IP).

`Info.plist` sets `NSAllowsLocalNetworking` so cleartext HTTP to localhost works in development.

## Format

From the repo root. SwiftFormat 0.64.7 (`.swiftformat`):

```bash
npm run format:ios
npm run format:ios:check
```

## Appium (Simulator)

From the repo root, with the API running (`npm run dev`) and Xcode available:

```bash
npm run appium:ios
```

That builds `Marlow.app` for the Simulator, ensures the XCUITest driver is installed under `.appium/`, and runs shared WebDriverIO specs in [`appium/`](../../appium/) (same suite as `npm run appium:android`).

Appium enables a reverse-proxy MITM by default (`MARLOW_MITM=1`) and injects `MARLOW_API_BASE=http://127.0.0.1:4010` so screens can `waitForApi` / `withApiWait` on gateway traffic. When a spec fails and `CURSOR_API_KEY` is set, suggestive heal writes a cause and a fix to `appium/heal/proposals/` and does not change the app or the suite. See [appium/README.md](../../appium/README.md). Manual steps for the same accessibility ids are in [`docs/test-cases/`](../../docs/test-cases/).

Optional env:

| Variable             | Default                           | Purpose                                                           |
| -------------------- | --------------------------------- | ----------------------------------------------------------------- |
| `MARLOW_APP_PATH`    | `ios/Marlow/build/.../Marlow.app` | Prebuilt `.app` (skips rebuild only if you call `appium:ios:run`) |
| `MARLOW_IOS_DEVICE`  | `iPhone 16`                       | Simulator device name                                             |
| `MARLOW_IOS_VERSION` | (unset)                           | Pin iOS version when needed                                       |
| `MARLOW_MITM`        | `1`                               | Set `0` to hit `:4000` directly (no API-wait proxy)               |

If the app is already built:

```bash
npm run appium:ios:run
```

## XCUITest

Native UI tests live in `MarlowUITests` and drive the Simulator through the accessibility ids. They are separate from the shared Appium suite: Appium signs in as `ios@marlow.test` through the MITM proxy, and these tests sign in as `customer@marlow.test` against `:4000`. The API must already be running (`npm run dev`), because sign-in calls it. This script does not start the API.

```bash
npm run xcuitest
```

That runs `MarlowUITests` on `MARLOW_IOS_DEVICE` (default `iPhone 17`). The suite signs in with the seeded fields (`customer@marlow.test` / `datalab`), then covers the sale banner, shop search, adding the clock to the cart, the checkout form, saving the clock to the wishlist, the orders list, the account email, and sign-out.

## v1 scope

Login, shop search/list, product detail, cart, ship checkout, orders, and account. Staff/admin screens stay on the web app.
