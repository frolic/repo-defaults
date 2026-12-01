Remove the pnpm dedupe check from CI

This removes the dedupe check from the Checks workflow, because it can fail when nobody changed the lockfile. The check looks up version ranges in the registry again each time it runs. If a new npm release clears `minimumReleaseAge`, pnpm may merge versions in a lockfile that hasn't changed. All branches then go red until someone commits a dedupe, as they did on 2026-11-09.

The check is redundant. The `autoDedupe: true` setting in `pnpm-workspace.yaml` already dedupes whenever an install writes the lockfile, and this change updates the comment on that setting to match.

Duplicates can still get in without an install, for example by merging two branches cleanly, by committing with `--no-verify`, or by editing on the web. They stay until the next install that writes the lockfile. They cost disk space and bundle size, but they don't break anything.
