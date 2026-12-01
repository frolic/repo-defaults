Remove the dedupe check from CI

This removes the `pnpm dedupe --check` step from the Checks workflow. The step failed when nobody had changed the lockfile, because `pnpm dedupe` resolves version ranges against the registry again. If a new npm release clears `minimumReleaseAge`, the check can collapse versions in an unchanged lockfile. Every branch then stays red until someone commits a dedupe. This happened in another repo on 2026-11-09.

The step added little because `autoDedupe: true` in `pnpm-workspace.yaml` already dedupes on every install that writes the lockfile. The comment above that setting no longer mentions the CI check.

Duplicates can still enter the lockfile without an install, for example through a clean merge of two branches, `--no-verify`, or a web edit. They now stay until the next install that writes the lockfile. They cost disk space and bundle size, not correctness.
