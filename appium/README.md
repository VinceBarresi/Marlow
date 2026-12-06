# Marlow Appium tests

WebDriverIO + Appium coverage for the native customer apps. iOS uses Appium's XCUITest driver and Android uses UiAutomator2. Screen objects and specs are shared; both platforms expose the same accessibility ids.

Native XCUITest, without Appium, lives in [`ios/Marlow/MarlowUITests`](../ios/Marlow/MarlowUITests) and runs with `npm run xcuitest`. That suite signs in as `customer@marlow.test` and talks to the API on `:4000` directly.

Native Espresso tests, without Appium, live in [`android/Marlow/app/src/androidTest`](../android/Marlow/app/src/androidTest) and run with `npm run espresso`. That suite signs in as `customer@marlow.test` and talks to the API at `http://10.0.2.2:4000`.

## Prerequisites

- Marlow API on `http://127.0.0.1:4000` (`npm run dev` from the repo root)
- Node deps installed at the repo root (`npm install`)

### iOS

- Xcode 15+ with an iOS Simulator

### Android

- JDK 17+, Android SDK, and a running emulator or device (`adb devices`)
- `ANDROID_HOME` (or the default `~/Library/Android/sdk`)

## Run

```bash
npm run appium:ios
npm run appium:android
```

Each script builds the platform app, installs the Appium driver into `.appium/` if needed, then runs the specs.

Prebuilt app only:

```bash
npm run appium:ios:run
npm run appium:android:run
```

## Layout

| Path                                        | Role                                              |
| ------------------------------------------- | ------------------------------------------------- |
| `wdio.ios.conf.ts` / `wdio.android.conf.ts` | Platform capabilities                             |
| `wdio.shared.ts`                            | Shared Mocha config + MITM lifecycle              |
| `helpers/mitm.ts`                           | Reverse-proxy MITM + `waitForApi` / `withApiWait` |
| `screens/`                                  | Screen helpers (`$("~id")`)                       |
| `specs/`                                    | Mocha specs (shared)                              |

## Env overrides

| Variable                  | Default / notes                                    |
| ------------------------- | -------------------------------------------------- |
| `MARLOW_APP_PATH`         | Built iOS `.app`                                   |
| `MARLOW_IOS_DEVICE`       | `iPhone 16`                                        |
| `MARLOW_ANDROID_APP_PATH` | Built debug APK                                    |
| `MARLOW_ANDROID_DEVICE`   | `Android Emulator`                                 |
| `MARLOW_ANDROID_UDID`     | Optional `adb` serial                              |
| `APPIUM_HOME`             | `$REPO/.appium`                                    |
| `MARLOW_MITM`             | `1` — reverse-proxy MITM on (set `0` to disable)   |
| `MARLOW_MITM_PORT`        | `4010`                                             |
| `MARLOW_API_UPSTREAM`     | `http://127.0.0.1:4000` (real gateway)             |
| `CURSOR_API_KEY`          | Unset — suggestive heal stays off                  |
| `MARLOW_HEAL`             | Unset — on when `CURSOR_API_KEY` is set; `0` skips |
| `MARLOW_HEAL_MODEL`       | `composer-2.5`                                     |

Seed customers: iOS specs sign in as `ios@marlow.test`, Android as `android@marlow.test` (`nativeCustomer()`), so carts/wishlists do not collide with Cypress/Playwright workers. Password `datalab`.

## MITM proxy + API waits

Localhost traffic bypasses a device HTTP proxy, so Appium runs a small **reverse proxy** (`helpers/mitm.ts`):

- Listens on `0.0.0.0:4010`, forwards to the gateway, records method/path/status
- iOS Simulator gets `MARLOW_API_BASE=http://127.0.0.1:4010` via XCUITest `processArguments.env`
- Android debug APK is built with `-Pmarlow.apiBaseUrl=http://10.0.2.2:4010`

**Prefer API waits over element-only waits** whenever the app hits the gateway. Put them in screen objects:

| Helper                         | When                                                                      |
| ------------------------------ | ------------------------------------------------------------------------- |
| `waitForApi({ method, path })` | Screen load that may already have completed (tab keep-alive / cold start) |
| `withApiWait(match, action)`   | Click/submit that always triggers a **new** request                       |

```ts
import { waitForApi, withApiWait } from "../helpers/mitm.js";

await waitForApi({ method: "GET", path: /^\/api\/products(\?|$)/ });

await withApiWait({ method: "POST", path: "/api/checkout" }, async () => {
  await this.submit.click();
});
```

Examples already wired: login → `/api/login` + products, shop products/sale, product detail + cart/wishlist writes, cart + checkout payment-methods, checkout POST, orders list/detail/receipt, wishlist GET/DELETE, logout.

Shared specs today: `login`, `shop`, `flash-sale`, `gift-receipt`, `wishlist`. Manual checklists for those flows and for promo codes, reviews, stock alerts, returns, and saved addresses are in [`docs/test-cases/`](../docs/test-cases/). Accessibility ids match the web `data-testid` values named in those cases.

## Suggestive heal

When a spec fails and `CURSOR_API_KEY` is set, the runner starts a Cursor agent in plan mode with read-only tools. Its rules are [`.cursor/rules/suggestive-heal.mdc`](../.cursor/rules/suggestive-heal.mdc). The agent sees the error, the stack, a screenshot, the accessibility tree of the current screen, and the network traffic including request and response bodies. It names the cause and writes the fix it suggests to `appium/heal/proposals/`. It does not edit the app or the suite, and it does not open a pull request. The next failure of that same test includes the previous suggestion, so a wrong cause is not repeated.

Browser self-heal is the other loop: it edits Cypress and Playwright and opens a pull request. Suggestive heal is iOS and Android only.

Keep the key in your environment, or in the `CURSOR_API_KEY` GitHub Actions secret. It is not committed. Set `MARLOW_HEAL=0` to skip the suggestion.
