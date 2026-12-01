Remove the dedupe check from the Checks workflow

The dedupe check could fail on a lockfile that nobody had changed. `pnpm dedupe` resolves version ranges against the registry again. When a new npm release clears `minimumReleaseAge`, it can collapse versions in an unchanged lockfile. On 2026-11-09 this turned every branch red in one of our repos until someone committed a dedupe.

Because `autoDedupe: true` in `pnpm-workspace.yaml` already dedupes on every install that writes the lockfile, this change removes the `pnpm dedupe --check` step. It also updates the comment above that setting, which said the setting existed for the check.

Duplicates can still land without an install, for example through a clean merge of two branches, `--no-verify`, or a web edit. They stay until the next install that writes the lockfile. They cost disk space and bundle size, not correctness.
