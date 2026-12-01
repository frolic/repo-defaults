CI is red because of the `pnpm dedupe --check` step in the Checks workflow. I opened https://github.com/tldraw/tldraw/pull/11400 to remove it.

The step resolves version ranges against the registry again. It can fail even when nobody changed the lockfile. When a new npm release clears `minimumReleaseAge`, the check can collapse versions in a lockfile that is unchanged.

Without the step, duplicates that land without a resolving install stay until the next install that writes the lockfile. Lingering duplicates cost disk space and bundle size. They don't affect correctness.
