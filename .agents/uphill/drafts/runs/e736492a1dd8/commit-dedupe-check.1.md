Remove the pnpm dedupe check from CI

CI no longer checks the lockfile for duplicate dependencies. This removes the `pnpm dedupe --check` step from the Checks workflow.

The check could fail when nobody had touched the lockfile. It resolves version ranges against the registry again. If a new npm release clears `minimumReleaseAge`, it can collapse versions in an unchanged lockfile. All branches then turned red until someone committed a dedupe. This happened in a private repo on 2026-11-09.

The check was also mostly redundant. Since `pnpm-workspace.yaml` sets `autoDedupe: true`, pnpm already dedupes whenever an install writes the lockfile. I reworded the comment on that setting to drop the mention of CI.

Some duplicates can still get in without an install. This happens after a clean merge of two branches, after a commit made with `--no-verify`, or after an edit on the web. They stay until the next install that writes the lockfile. They cost disk space and bundle size, but they don't break anything.
