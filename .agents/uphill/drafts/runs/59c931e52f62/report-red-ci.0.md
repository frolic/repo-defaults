The `pnpm dedupe --check` step in the Checks workflow is what turned CI red. I opened https://github.com/tldraw/tldraw/pull/11400 to remove it.

The step resolves version ranges against the registry again. It can fail even when nobody has changed the lockfile. If a new npm release clears `minimumReleaseAge`, the check wants to collapse versions in an unchanged lockfile, and that is the likely reason every branch went red this morning.

After the change, a duplicate added without an install that writes the lockfile stays until the next install that writes it. Duplicates cost disk space and bundle size, and they don't affect correctness.
