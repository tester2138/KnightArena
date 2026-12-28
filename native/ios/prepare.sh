#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
if ! command -v node >/dev/null; then
 export PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
fi
node -e "if(process.versions.node.split('.')[0] !== '24')throw Error('Use Node 24')"
node native/pack.cjs
sips -z 1024 1024 identity/dagger-512.png --out native/ios/Assets.xcassets/AppIcon.appiconset/Dagger.png
