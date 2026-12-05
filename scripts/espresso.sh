#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID_DIR="$ROOT/android/Marlow"

if [[ -z "${ANDROID_HOME:-}${ANDROID_SDK_ROOT:-}" ]]; then
  DEFAULT_SDK="$HOME/Library/Android/sdk"
  if [[ -d "$DEFAULT_SDK" ]]; then
    export ANDROID_HOME="$DEFAULT_SDK"
    export ANDROID_SDK_ROOT="$DEFAULT_SDK"
  else
    echo "ANDROID_HOME / ANDROID_SDK_ROOT not set and $DEFAULT_SDK missing." >&2
    echo "Install Android Studio / SDK, then set ANDROID_HOME." >&2
    exit 1
  fi
fi

SDK="${ANDROID_HOME:-$ANDROID_SDK_ROOT}"
if [[ ! -f "$ANDROID_DIR/local.properties" ]]; then
  echo "sdk.dir=$SDK" >"$ANDROID_DIR/local.properties"
  echo "Wrote $ANDROID_DIR/local.properties"
fi

if ! command -v adb >/dev/null 2>&1; then
  export PATH="$SDK/platform-tools:$PATH"
fi

if ! command -v adb >/dev/null 2>&1; then
  echo "adb not found. Install Android platform-tools." >&2
  exit 1
fi

DEVICES="$(adb devices | awk 'NR>1 && $2=="device" {print $1}')"
if [[ -z "$DEVICES" ]]; then
  echo "No Android device/emulator online. Start an AVD and retry." >&2
  exit 1
fi

API_BASE="${MARLOW_ANDROID_API_BASE:-http://10.0.2.2:4000}"
echo "Running Espresso tests (API_BASE_URL=${API_BASE})"
(
  cd "$ANDROID_DIR"
  ./gradlew connectedDebugAndroidTest --quiet "-Pmarlow.apiBaseUrl=${API_BASE}"
)
