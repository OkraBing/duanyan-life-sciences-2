#!/bin/bash
set -euo pipefail
hdiutil verify release/*.dmg
APP="$(find release -maxdepth 2 -name 'Duanyan.app' -print -quit)"
BIN="$APP/Contents/MacOS/Duanyan"
ARCH="$1"
if [[ "$ARCH" == x64 ]]; then ARCH=x86_64; fi
lipo "$BIN" -verify_arch "$ARCH"
codesign --verify --deep --strict "$APP"
echo "Verified $ARCH package"
if [[ "$(uname -m)" != "$ARCH" ]]; then
  echo "Non-native target. Skipping packaged launch."
  exit 0
fi
PROFILE="$(mktemp -d)"
"$BIN" --user-data-dir="$PROFILE" >"$PROFILE/launch.log" 2>&1 &
PID=$!
trap 'kill "$PID" 2>/dev/null || true' EXIT
for attempt in {1..40}; do
  if [[ -d "$PROFILE/IndexedDB/duanyan_local_0.indexeddb.leveldb" ]] && kill -0 "$PID" 2>/dev/null; then
    echo "Production application opened local origin"
    exit 0
  fi
  if ! kill -0 "$PID" 2>/dev/null; then break; fi
  sleep 1
done
tail -50 "$PROFILE/launch.log"
exit 1
