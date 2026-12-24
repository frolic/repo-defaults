# Alchemy helpers

Helpers for repos that you deploy with [Alchemy](https://alchemy.run). Alchemy and Effect are peer dependencies, so your repo's own versions are used, and neither one is installed for the rest of repo-defaults.

The only helper so far is the drift report.

## Drift report

Drift is a change made outside Alchemy, such as in the Cloudflare dashboard, to a resource that your stack declares. With no terminal, `alchemy drift` prints only the names of the resources that drifted. With the drift report, you see each attribute that differs, with its value from the last deploy and its value now:

```
1 resource in prod differs from the last deploy:

always-use-https (Cloudflare.Zone.Setting)
  value: deployed "on", now "off" (declared in code, the deploy puts it back)
```

- On each line, you see whether the attribute is declared in your stack. `alchemy deploy --detect-drift` puts back only the declared ones. A match is made on the attribute's top-level name, so it's a guess, not a check of your code.
- A value that could be a secret is printed as `[redacted]`: an Effect `Redacted` value, an attribute whose name looks like a credential, and each value of a secret resource.
- Cloudflare's `created` and `modified` timestamps are skipped by default, because Cloudflare changes them when no one has edited anything. Pass `--ignore` to choose your own list.
- Nothing is repaired. When drift is found, the exit code is 2, as with `alchemy drift`.

It was written against alchemy 2.0.0-beta.87. The report is built on `Alchemist.Drift.scan` and the plan nodes in its `native` field, which are beta internals, so check the report after each Alchemy upgrade.

### Add it to a repo

With repo-defaults at `repo-defaults/`, as a copy or a submodule, add the package as a link:

```sh
pnpm add -D '@repo-defaults/alchemy@link:repo-defaults/packages/alchemy'
```

Nothing is published to npm or installed from the network. pnpm links `node_modules/@repo-defaults/alchemy` to the folder, and adds three lines to the lockfile. Alchemy and Effect are found in your own `node_modules`. For a submodule, check it out in each CI job that runs the report (`submodules: true` in `actions/checkout`). `pnpm install --frozen-lockfile` passes in a job without the submodule too, but the link is then empty.

### Run it

Run it with tsx, or another TypeScript loader, because Alchemy imports your stack file with a plain `import()`:

```sh
pnpm tsx node_modules/@repo-defaults/alchemy/src/cli.ts prod
pnpm tsx node_modules/@repo-defaults/alchemy/src/cli.ts prod --stack infra/alchemy.run.ts --ignore created,modified,etag
```

From your own script, import `logDrift` from @repo-defaults/alchemy/drift and call `logDrift({ stage: 'prod' })`. `report(scan, { stage })` gives you the lines without printing them.

### Log drift before a deploy

This GitHub Actions step logs the drift, adds it to the job summary, and never fails the job. Run the deploy after it with `--detect-drift --yes` if you want your code to win over dashboard edits:

````yaml
- name: Log drift
  run: |
    code=0
    pnpm --silent tsx node_modules/@repo-defaults/alchemy/src/cli.ts prod > drift.log 2>&1 || code=$?
    cat drift.log
    if [ "$code" = 0 ]; then
      exit 0
    fi
    {
      if [ "$code" = 2 ]; then
        echo "## Drift in prod"
      else
        echo "## The drift check failed (exit $code)"
      fi
      echo
      echo '```'
      cat drift.log
      echo '```'
    } >> "$GITHUB_STEP_SUMMARY"
    echo "::warning::The drift check exited $code. The job summary has its output."
- run: pnpm alchemy deploy --stage prod --yes --no-input --detect-drift
````
