Remove the dedupe check from CI

Duplicate dependencies no longer turn CI red. This removes the `pnpm dedupe --check` step from the Checks workflow.

The step re-resolved version ranges against the registry, so it could fail on a lockfile that nobody had changed. A new npm release clearing `minimumReleaseAge` was enough. On 2026-11-09 that failed every branch in one of our other repos until someone committed a dedupe.

Installs still dedupe on their own, thanks to `autoDedupe: true` in `pnpm-workspace.yaml`. I reworded the comment on that setting, because it said the setting was there to pass the CI check.

Duplicates can still get in without an install. A clean merge of two branches, `--no-verify`, or a web edit can do it. They stay until the next install that writes the lockfile, which costs some disk space and bundle size but breaks nothing.
