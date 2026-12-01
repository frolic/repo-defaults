CI is red on every branch because the `pnpm dedupe --check` step in the Checks workflow fails. I opened https://github.com/tldraw/tldraw/pull/11400 to remove it.

The step resolves version ranges against the registry again. It can fail even when nobody changed the lockfile. When a new npm release clears `minimumReleaseAge`, the check collapses versions in the unchanged lockfile and fails.

Without the step, a duplicate that arrives without a resolving install stays until the next install that writes the lockfile. Lingering duplicates cost disk space and bundle size, not correctness.
