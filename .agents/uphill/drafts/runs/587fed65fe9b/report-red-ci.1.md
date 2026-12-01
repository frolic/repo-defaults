I found the cause and opened https://github.com/tldraw/tldraw/pull/11400 to fix it.

The Checks workflow runs `pnpm dedupe --check`, which looks up version ranges in the registry again. It can fail on a lockfile nobody touched. When a new npm release clears `minimumReleaseAge`, the check collapses versions in the lockfile and every branch turns red.

The PR removes the step. If duplicates arrive without a resolving install, they stay until the next install writes the lockfile. They take up disk space and add to bundle size, but they don't break anything.
