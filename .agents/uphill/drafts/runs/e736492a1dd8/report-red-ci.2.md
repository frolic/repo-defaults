Every branch fails CI because of the dedupe check. I opened https://github.com/tldraw/tldraw/pull/11400 to remove that step from the Checks workflow.

The check runs `pnpm dedupe`, which looks up version ranges in the registry again. Because of that, it can fail when nobody changed the lockfile. If a new npm release clears `minimumReleaseAge`, it tries to collapse versions in the lockfile.

Without the step, duplicates stay in the lockfile until the next install writes it. They cost disk space and bundle size. They don't break anything.
