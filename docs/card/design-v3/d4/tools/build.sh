#!/bin/sh
# Build the prototype: card.js (the card alone, what HA would load) and demo.js (card + sample data + fake live context).
set -e
D=$(cd "$(dirname "$0")/.." && pwd)
ESB="$D/../../../../frontend/node_modules/.bin/esbuild"
"$ESB" "$D/proto/src/card.ts" --bundle --minify --format=esm --target=es2021 --outfile="$D/proto/card.js"
"$ESB" "$D/proto/src/demo.ts" --bundle --minify --target=es2021 --outfile="$D/proto/demo.js"
printf 'card.js gzip: '; gzip -9c "$D/proto/card.js" | wc -c
