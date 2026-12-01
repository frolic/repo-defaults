Remove the pnpm dedupe check from CI

Remove the `pnpm dedupe --check` step from the Checks workflow. `autoDedupe: true` in `pnpm-workspace.yaml` already dedupes on every install that writes the lockfile.

The check could fail when nobody had changed the lockfile, because `pnpm dedupe` resolves version ranges against the registry again. If a new npm release clears `minimumReleaseAge`, the check can collapse versions in an unchanged lockfile. Every branch then turned red until someone committed a dedupe. This happened in tldraw-internal on 2026-11-09.

Without the check, duplicates stay until the next install that writes the lockfile. A clean merge of two branches, `--no-verify`, or a web edit can add them. They cost disk space and bundle size, not correctness.

The comment above `autoDedupe` in `pnpm-workspace.yaml` no longer mentions the CI check.
