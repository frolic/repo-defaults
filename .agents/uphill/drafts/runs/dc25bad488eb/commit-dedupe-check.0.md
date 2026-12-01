Remove the pnpm dedupe check from CI

The Checks workflow no longer runs `pnpm dedupe --check`, because it can fail when nobody has changed the lockfile.

The command resolves version ranges against the registry again. If a new npm release clears `minimumReleaseAge`, it can collapse versions in an unchanged lockfile, and every branch stays red until someone commits a dedupe.

The check added little, because `autoDedupe: true` in `pnpm-workspace.yaml` already dedupes on every install that writes the lockfile. The comment on that setting no longer mentions CI.

Duplicates can still land without an install, for example through a clean merge of two branches, `--no-verify`, or a web edit. They stay until the next install that writes the lockfile. They cost disk space and bundle size, not correctness.
