#!/bin/zsh
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
src="$root/native/calendar/CalendarWeek.swift"
plist="$root/native/calendar/Info.plist"
app="$root/native/calendar/CalendarWeek.app"
macos="$app/Contents/MacOS"
out="$macos/calendar-week"
legacy="$root/native/calendar/calendar-week"
mkdir -p "$macos"
cp "$plist" "$app/Contents/Info.plist"
swiftc -O -parse-as-library "$src" -o "$out" \
  -framework EventKit \
  -framework Foundation \
  -framework CoreGraphics \
  -framework AppKit \
  -Xlinker -sectcreate -Xlinker __TEXT -Xlinker __info_plist -Xlinker "$plist"
codesign --force --deep --sign - "$app" >/dev/null
cp "$out" "$legacy"
echo "Built $out"
