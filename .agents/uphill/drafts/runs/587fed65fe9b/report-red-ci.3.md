I found the cause and opened a PR that removes the failing step: https://github.com/tldraw/tldraw/pull/11400

The step is `pnpm dedupe --check` in the Checks workflow. Because it resolves version ranges against the registry again, it can fail even if nobody touched the lockfile. When a new npm release clears `minimumReleaseAge`, the check wants to collapse versions in the lockfile as it stands.

After the PR merges, duplicates that land without a resolving install will stay until the next install writes the lockfile. They cost disk space and bundle size, but they don't break anything.
