#!/bin/sh
# Uruchamia testy logiki Mile (korzysta z jsc dostepnego w macOS).
cd "$(dirname "$0")/.." || exit 1
JSC="/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc"
if [ ! -x "$JSC" ]; then
  echo "Nie znaleziono jsc (JavaScriptCore) w systemie." >&2
  exit 1
fi
"$JSC" tests/core.test.js
