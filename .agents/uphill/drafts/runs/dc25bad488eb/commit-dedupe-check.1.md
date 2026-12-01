Remove the duplicate dependency check from CI

CI no longer checks for duplicate dependencies, because the check could fail on a lockfile that nobody had changed. The `pnpm dedupe --check` step resolves version ranges against the registry again. When a new npm release clears `minimumReleaseAge`, it can collapse versions in an unchanged lockfile, and every branch turns red until someone commits a dedupe.

The check was also mostly redundant, since `autoDedupe: true` already dedupes on every install that writes the lockfile. Duplicates can still get in without an install, for example through a clean merge of two branches, `--no-verify`, or an edit on the web. They stay until the next install that writes the lockfile. That costs disk space and bundle size but does not affect correctness, so I think the trade is worth it.

The comment above `autoDedupe` in `pnpm-workspace.yaml` no longer mentions the CI check.
