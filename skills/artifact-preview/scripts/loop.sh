#!/bin/sh
# Waits until a watched source file changes after the last build, then runs prepare.sh once and
# prints its summary. Run it in the background, so its exit wakes you to publish.
here=$(cd "$(dirname "$0")" && pwd)
PREVIEW_DIR=${PREVIEW_DIR:-$HOME/artifact-preview}
. "$PREVIEW_DIR/config.sh"
stamp="$PREVIEW_DIR/built"
[ -e "$stamp" ] || touch "$stamp"

changed() {
  find $WATCH -newer "$stamp" -type f -not -path "$IGNORE" -print -quit 2>/dev/null
}
while [ -z "$(changed)" ]; do sleep 2; done
# Several workers edit at once: wait for a quiet moment, so one build takes all their edits.
sleep 3
touch "$stamp"
"$here/prepare.sh" 2>&1 | tail -3
