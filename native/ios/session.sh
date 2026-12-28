#!/bin/bash
# Native integration test on disposable CI simulators only.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_OS:-}" == macOS ]]
practice="${1:?Pass the packaged practice simulator app}"
work=$(mktemp -d)
id= pid=
clean() {
  if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; fi
  if [[ -n "$id" ]]; then xcrun simctl delete "$id" || true; fi
  rm -rf "$work"
}
trap clean EXIT

# Use the release renderer and navigation policy. Substitute the endpoint
# only in this throwaway copy. Nothing here is packaged in the app or site.
mkdir "$work/ios"
cp -R native/ios/{DaggerOnline.xcodeproj,Assets.xcassets,Game.xcconfig,PrivacyInfo.xcprivacy} "$work/ios/"
ln -s "$PWD/native/generated" "$work/generated"
sed -e 's/"daggeronline.com"/"127.0.0.1"/' -e 's/host + "\/mobile.html"/host + ":18443\/mobile.html"/' \
    -e 's/url.port == nil/url.port == 18443/g' native/ios/App.swift > "$work/ios/App.swift"
grep -q 'host + ":18443/mobile.html"' "$work/ios/App.swift"
if grep -q 'daggeronline.com' "$work/ios/App.swift"; then exit 1; fi
xcodebuild -quiet -project "$work/ios/DaggerOnline.xcodeproj" -scheme DaggerOnline -configuration Release \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath "$work/build" CODE_SIGNING_ALLOWED=NO build
app="$work/build/Build/Products/Release-iphonesimulator/DaggerOnline.app"
npm install --ignore-scripts --no-package-lock --no-audit --no-fund --omit=dev
ARENA_SOCKET=wss://127.0.0.1 VERCEL_ENV=production node web-build.js

# Trust only an ephemeral loopback CA inside fresh, disposable simulators.
(
  cd "$work"
  openssl req -x509 -nodes -newkey rsa:2048 -sha256 -days 1 -subj /CN=LocalTestCA \
    -keyout ca.key -out ca.pem -config <(printf '[req]\ndistinguished_name=dn\nx509_extensions=ca\n[dn]\n[ca]\nbasicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign,cRLSign\n')
  openssl req -new -nodes -newkey rsa:2048 -subj /CN=127.0.0.1 -keyout server.key -out server.csr
  openssl x509 -req -sha256 -in server.csr -CA ca.pem -CAkey ca.key -CAcreateserial -days 1 -out server.pem \
    -extfile <(printf 'subjectAltName=IP:127.0.0.1\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nbasicConstraints=CA:FALSE\n')
  openssl x509 -in ca.pem -outform der -out ca.cer
)
for family in iPad iPhone; do
  read -r type runtime < <(xcrun simctl list devices available -j | python3 -c '
import json,sys
devices=json.load(sys.stdin)["devices"]
print(*next((d["deviceTypeIdentifier"],r) for r in reversed(list(devices)) if ".iOS-" in r for d in devices[r] if d["name"].startswith(sys.argv[1])))' "$family")
  echo "Native TLS session on $type $runtime"
  id=$(xcrun simctl create "LocalGame-$family" "$type" "$runtime")
  xcrun simctl bootstatus "$id" -b
  xcrun simctl keychain "$id" add-root-cert "$work/ca.cer"
  xcrun simctl install "$id" "$app"
  rm -f "$work/ready"
  node native/ios/session.cjs "$work" &
  pid=$!
  for attempt in {1..30}; do
    [[ -s "$work/ready" ]] && break
    kill -0 "$pid"
    sleep 1
  done
  test -s "$work/ready"
  xcrun simctl launch "$id" com.daggeronline.game
  if ! wait "$pid"; then
    pid=
    xcrun simctl io "$id" screenshot "$family-session.png"
    exit 1
  fi
  pid=
  echo "$family native multiplayer passed"
  # Keep the already booted device for practice. Each app has its own ID and data.
  xcrun simctl terminate "$id" com.daggeronline.game
  bash native/ios/smoke.sh "$practice" "$family" "$id"
  xcrun simctl delete "$id"
  id=
done
