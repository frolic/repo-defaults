I found the cause. The `pnpm dedupe --check` step in the Checks workflow fails even when nobody touched the lockfile.

The step looks up version ranges in the registry again. When a new npm release clears `minimumReleaseAge`, it wants to collapse versions in the unchanged lockfile.

I opened https://github.com/tldraw/tldraw/pull/11400 to remove the step. If a duplicate gets in without a resolving install, it will now stay until the next install writes the lockfile. That costs disk space and bundle size, but it doesn't break anything.
