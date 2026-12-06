# Marlow Android

Jetpack Compose customer app mirroring [`ios/Marlow`](../../ios/Marlow) (login, shop, product, cart, checkout, orders, account). Architecture notes: [ARCHITECTURE.md](ARCHITECTURE.md).

## Prerequisites

- JDK 17+ (Android Studio’s JBR is fine)
- Android SDK + emulator via Android Studio (`ANDROID_HOME`, usually `~/Library/Android/sdk`)
- Marlow API on the host (`npm run dev` from the repo root)

Emulator traffic uses `http://10.0.2.2:4000` by default (host loopback). Appium builds point at the MITM proxy (`http://10.0.2.2:4010`) unless `MARLOW_MITM=0`. Override at build time:

```bash
./gradlew assembleDebug -Pmarlow.apiBaseUrl=http://192.168.1.10:4000
```

## Open / build

```bash
# from android/Marlow
cp local.properties.example local.properties   # set sdk.dir
./gradlew assembleDebug
```

APK: `app/build/outputs/apk/debug/app-debug.apk`

Boot an AVD (Device Manager, or `emulator -avd <name>`), then confirm `adb devices`.

## Accessibility ids

Compose controls use `Modifier.a11y("…")` with the same ids as iOS `.accessibilityIdentifier` / web `data-testid` (e.g. `login-email`, `shop-search`, `tab-account`) so Appium `$("~id")` selectors stay shared.

## Format

From the repo root. ktlint 1.5.0 (`.editorconfig` keeps the 2-space indent):

```bash
npm run format:android
npm run format:android:check
```

## Appium

From the repo root, with the API and emulator up:

```bash
npm run appium:android
```

Shared specs/screens: [`appium/`](../../appium/). MITM API waits (`waitForApi` / `withApiWait`) are preferred over element-only waits. When a spec fails and `CURSOR_API_KEY` is set, suggestive heal writes a cause and a fix to `appium/heal/proposals/` and does not change the app or the suite. See [appium/README.md](../../appium/README.md). Manual steps for the same accessibility ids are in [`docs/test-cases/`](../../docs/test-cases/).

## Espresso

Native instrumentation tests live in `app/src/androidTest`. They use Espresso's `AndroidJUnitRunner` and the Compose test APIs, because the UI is Compose. They are separate from the shared Appium suite: Appium signs in as `android@marlow.test` through the MITM proxy, and these tests sign in as `customer@marlow.test` against `http://10.0.2.2:4000`. The API must already be running (`npm run dev`), and an emulator must be online. This script does not start either one.

```bash
npm run espresso
```

The suite covers the sale banner, shop search, adding the clock to the cart, the checkout form, saving the clock to the wishlist, the orders list, the account email, and sign-out.
