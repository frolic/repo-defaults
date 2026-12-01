Remove the duplicate dependency check from CI

The Checks workflow no longer runs `pnpm dedupe --check`, because it can fail when nobody has changed the lockfile. `pnpm dedupe` resolves version ranges against the registry again. If a new npm release clears `minimumReleaseAge`, the check can collapse versions in an unchanged lockfile, and every branch turns red until someone commits a dedupe. This happened on 2026-11-09.

`autoDedupe: true` in `pnpm-workspace.yaml` already dedupes on every install that writes the lockfile, so the check added little. The comment above that setting now describes it without mentioning CI.

Duplicates can still arrive without an install, for example through a clean merge of two branches, `--no-verify`, or a web edit. They stay until the next install that writes the lockfile. They cost disk space and bundle size, not correctness.
