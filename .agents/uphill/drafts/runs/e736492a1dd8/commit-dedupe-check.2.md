Remove the dedupe check from the Checks workflow

The Checks workflow no longer runs `pnpm dedupe --check`. The check looks up version ranges in the registry again, so it can fail when nobody touched the lockfile. A new npm release that clears `minimumReleaseAge` can collapse versions in an unchanged lockfile. Every branch then fails until someone commits a dedupe. This happened in November in one of our repos.

We don't need the check, because `autoDedupe: true` in `pnpm-workspace.yaml` already dedupes whenever an install writes the lockfile. I also edited the comment on that setting to drop the mention of CI.

Duplicates can still get in without an install, for example from a clean merge of two branches, a commit with `--no-verify`, or an edit on the web. They stay until the next install that writes the lockfile. They cost disk space and bundle size but break nothing.
