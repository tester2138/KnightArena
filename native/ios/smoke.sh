#!/bin/bash
set -euo pipefail
app="${1:?Pass simulator .app path}"
bundle=com.daggeronline.game.preview
for family in iPhone iPad; do
  if [[ -n "${3:-}" ]]; then
    [[ "$family" == "$2" ]] || continue
    id=$3
  else
    id=$(xcrun simctl list devices available -j | python3 -c '
import json,sys
devices=json.load(sys.stdin)["devices"]
print(next(device["udid"] for key in reversed(list(devices)) if ".iOS-" in key for device in devices[key] if device["name"].startswith(sys.argv[1])))' "$family")
  fi
  echo "Testing $family"
  xcrun simctl bootstatus "$id" -b
  xcrun simctl install "$id" "$app"
  container=$(xcrun simctl get_app_container "$id" "$bundle" data)
  marker="$container/Documents/arena-ok"
  rm -f "$marker"
  xcrun simctl launch "$id" "$bundle" -PracticeTest
  for attempt in {1..95}; do
    if [ -s "$marker" ]; then break; fi
    sleep 1
  done
  xcrun simctl io "$id" screenshot "$family.png"
  xcrun simctl shutdown "$id"
  test -s "$marker"
  echo "$family passed packaged WebGL combat and touch controls"
done
