Remove the dedupe check from the Checks workflow

The dedupe check in CI could fail even when nobody had touched the lockfile. It looks up version ranges in the registry again. If a new npm release cleared `minimumReleaseAge`, it collapsed versions in an unchanged lockfile. Then all branches turned red until someone committed a dedupe. This happened on 2026-11-09.

We already set `autoDedupe: true` in `pnpm-workspace.yaml`. On every install that writes the lockfile, it dedupes anyway, so the check is redundant. I also reworded the comment above the setting, because it mentioned the check.

Duplicates can still get in without an install. You can get them from a clean merge of two branches, a `--no-verify` commit, or a web edit. They stay until the next install that writes the lockfile. That costs disk space and bundle size but doesn't break anything.
