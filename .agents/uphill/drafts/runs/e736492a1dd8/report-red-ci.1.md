CI is failing because of the `pnpm dedupe --check` step in the Checks workflow, and I opened https://github.com/tldraw/tldraw/pull/11400 to remove it.

The check looks up version ranges in the registry again each time it runs. After a new npm release cleared `minimumReleaseAge`, it found versions to collapse in a lockfile that nobody had touched. That is why it fails on every branch.

Without the step, duplicates stay until the next install that writes the lockfile. That costs some disk space and bundle size, but the code still runs correctly.
