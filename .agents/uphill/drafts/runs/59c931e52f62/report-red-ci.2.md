CI is red because the dedupe check in the Checks workflow fails. I opened a PR that removes that step: https://github.com/tldraw/tldraw/pull/11400

The step runs `pnpm dedupe --check`, which resolves version ranges against the registry again. That means it can fail even when nobody changed the lockfile. When a new npm release clears `minimumReleaseAge`, the check collapses versions in an unchanged lockfile and fails.

After the PR merges, duplicates that land without a resolving install stay until the next install that writes the lockfile. They cost disk space and bundle size, and they don't affect correctness.
