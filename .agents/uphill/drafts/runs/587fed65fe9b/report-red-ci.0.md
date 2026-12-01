The dedupe check in the Checks workflow is what turned CI red. I opened https://github.com/tldraw/tldraw/pull/11400 to remove that step.

The step runs `pnpm dedupe --check`. Dedupe looks up version ranges in the registry again, and that can fail the check even when nobody changed the lockfile. If a new npm release clears `minimumReleaseAge`, it can collapse versions in an unchanged lockfile.

Without the step, duplicates that arrive without a resolving install stay until the next install writes the lockfile. They cost disk space and bundle size, but they don't break anything.
