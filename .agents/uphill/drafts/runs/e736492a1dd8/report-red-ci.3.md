I found the cause and opened https://github.com/tldraw/tldraw/pull/11400 to fix it.

The `pnpm dedupe --check` step in the Checks workflow fails on lockfiles nobody changed. It re-resolves version ranges against the registry. When a new npm release clears `minimumReleaseAge`, the check can try to collapse versions in an unchanged lockfile. The PR removes the step.

After that, duplicates can stay in the lockfile until the next install that writes it. They cost disk space and bundle size, but they don't break anything.
