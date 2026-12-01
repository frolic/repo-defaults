Remove the dedupe check from CI

CI no longer checks for duplicate dependencies, because the check could fail when nobody had touched the lockfile. It ran `pnpm dedupe --check`, which looks up version ranges in the registry again each time. A new npm release that clears `minimumReleaseAge` can then collapse versions in an unchanged lockfile. That happened on 2026-11-09, and every branch stayed red until someone committed a dedupe.

We don't need the check, since `autoDedupe: true` already dedupes on every install that writes the lockfile. I reworded the comment on that setting in `pnpm-workspace.yaml` to stop mentioning CI.

Duplicates can still get in without an install, for example from a clean merge of two branches, from `--no-verify`, or from an edit on the web. They stay until the next install that writes the lockfile. That costs disk space and bundle size, but it doesn't break anything.
