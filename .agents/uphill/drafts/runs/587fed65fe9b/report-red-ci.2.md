CI is red because a check fails even though nobody changed the lockfile. I opened https://github.com/tldraw/tldraw/pull/11400 to remove it.

The check is the `pnpm dedupe --check` step in the Checks workflow. It looks up version ranges in the registry again. If a new npm release clears `minimumReleaseAge`, it can collapse versions in the lockfile and fail. I haven't confirmed that a release did this today, but the timing fits.

Once the PR merges, you can add duplicates without noticing. They stay until the next install writes the lockfile. They cost disk space and bundle size, but they don't break anything.
