Stop checking for duplicate dependencies in CI

CI no longer fails on duplicate dependencies. The check ran `pnpm dedupe --check`, which resolves version ranges against the registry again. It can therefore fail when nobody changed the lockfile. When a new npm release clears `minimumReleaseAge`, it can collapse versions in an unchanged lockfile, and every branch turns red until someone commits a dedupe. That happened in one of our repos in November.

Deduping still happens, because `autoDedupe: true` in `pnpm-workspace.yaml` runs it on every install that writes the lockfile. Duplicates can arrive without an install, through a clean merge of two branches, `--no-verify`, or a web edit. They stay until the next install that writes the lockfile. They cost disk space and bundle size, not correctness.

This also updates the comment above `autoDedupe` to stop mentioning the CI check.
