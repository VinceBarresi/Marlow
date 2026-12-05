#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PROJECT="$ROOT/ios/Marlow/Marlow.xcodeproj"
DERIVED="$ROOT/ios/Marlow/build"
DEVICE="${MARLOW_IOS_DEVICE:-iPhone 17}"

XCODE_DEV="/Applications/Xcode.app/Contents/Developer"
if [[ -d "$XCODE_DEV" ]]; then
  export DEVELOPER_DIR="${DEVELOPER_DIR:-$XCODE_DEV}"
fi

if ! command -v xcodebuild >/dev/null 2>&1; then
  echo "xcodebuild not found. Install Xcode from the App Store." >&2
  exit 1
fi

echo "Running MarlowUITests on ${DEVICE}"
xcodebuild test \
  -project "$PROJECT" \
  -scheme Marlow \
  -configuration Debug \
  -destination "platform=iOS Simulator,name=$DEVICE" \
  -derivedDataPath "$DERIVED" \
  -only-testing:MarlowUITests
