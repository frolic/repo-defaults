Remove the dedupe check from CI

CI no longer checks for duplicate dependencies. This removes the `pnpm dedupe --check` step from the Checks workflow.

The check resolves version ranges against the registry again, so it can fail when nobody has changed the lockfile. On 2026-11-09 in one of our repos, a new npm release cleared `minimumReleaseAge`. The check then failed because it wanted to collapse versions in an unchanged lockfile. Every branch stayed red until someone committed a dedupe.

`autoDedupe: true` in `pnpm-workspace.yaml` already dedupes on every install that writes the lockfile. This change also updates the comment above that setting, which still said it keeps the CI check passing.

Duplicates can still land without an install, for example through a clean merge of two branches, `--no-verify`, or a web edit. They stay until the next install that writes the lockfile. They cost disk space and bundle size, not correctness.
