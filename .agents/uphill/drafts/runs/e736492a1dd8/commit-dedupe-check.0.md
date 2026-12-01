Remove the pnpm dedupe check from CI

This drops the dedupe check from the Checks workflow. The check could fail even when nobody had touched the lockfile. It asks the registry for version ranges again. If a new npm release clears `minimumReleaseAge`, the check can then want to merge versions. That happened on 2026-11-09, and every branch stayed red until someone committed a dedupe.

We don't need the check much. The workspace sets `autoDedupe: true`, so we already dedupe whenever an install writes the lockfile. I updated the comment on that setting to match.

Duplicates can still get in without an install. If you merge two branches cleanly, commit with `--no-verify`, or edit a file on the web, you may add one. It stays until you next run an install that writes the lockfile. That costs disk space and bundle size, but nothing breaks.
