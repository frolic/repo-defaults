#!/bin/sh
# Builds the site once, makes the output work in an artifact, and writes $PREVIEW_DIR/publish.json:
# the changed files in batches for publish_files, and the paths to remove. A lock runs one build at a time.
# Usage: prepare.sh [--no-build]
set -e
here=$(cd "$(dirname "$0")" && pwd)
PREVIEW_DIR=${PREVIEW_DIR:-$HOME/artifact-preview}
. "$PREVIEW_DIR/config.sh"
OUT=${OUT:-dist}
site="$PREVIEW_DIR/site"
log="$PREVIEW_DIR/build.log"

exec 9>"$PREVIEW_DIR/build.lock"
flock 9

if [ "$1" != "--no-build" ]; then
  (cd "$SITE" && sh -c "$BUILD") >"$log" 2>&1 || { tail -30 "$log"; exit 1; }
fi
rm -rf "$site"
cp -r "$SITE/$OUT" "$site"
for path in $DROP; do rm -rf "${site:?}/$path"; done
cp "$here/live.js" "$site/live.js"
node "$here/relocate.mjs" "$site" >>"$log"
node "$here/stabilize.mjs" "$site" ${BUILD_ID_PATTERN:+"$BUILD_ID_PATTERN"} >>"$log"
node "$here/changed.mjs" "$site" "$PREVIEW_DIR/hashes.json" >"$PREVIEW_DIR/publish.json"
node -e 'const p=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));console.log(`${p.changed} changed of ${p.total} files in ${p.batches.length} batches, ${p.remove.length} removed`);if(p.total>512)console.log("over the 512 files an artifact holds: add paths to DROP")' "$PREVIEW_DIR/publish.json"
