Remove the dedupe check from CI

We're dropping `pnpm dedupe --check` from the Checks workflow because it could fail when nobody had touched the lockfile.

Dedupe looks up version ranges in the registry again. When a new npm release clears `minimumReleaseAge`, it can collapse versions in a lockfile that hasn't changed. On 2026-11-09 this turned every branch red in one of our other repos until someone committed a dedupe.

We don't lose much, because `autoDedupe: true` already dedupes whenever an install writes the lockfile. Duplicates can still get in without an install, such as from a clean merge of two branches, `--no-verify`, or a web edit. They stay until the next install that writes the lockfile. They cost disk space and bundle size, but they don't break anything.

I also reworded the comment above `autoDedupe`, which mentioned the CI check.
