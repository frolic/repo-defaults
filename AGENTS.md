# repo-defaults agent guide

This repo holds the rules and tooling that other repos include as a committed copy at `repo-defaults/` or as a git dependency. Follow [writing.md](writing.md), [typescript.md](typescript.md), [principles.md](principles.md), and [workflow.md](workflow.md) here too. See [README.md](README.md) for how a repo includes each file. When you make a choice that no doc covers, log it in [decisions.md](decisions.md).

## Commands

| Command                                                        | What it does                                                                                                                                                                               |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm check`                                                   | Format with oxfmt, lint with oxlint, and type-check, fixing what it can (`vp check --fix`).                                                                                                |
| `pnpm check:types`                                             | `tsc -p tsconfig.json` over `src/` and `test/`.                                                                                                                                            |
| `pnpm test`                                                    | The rule tests, the prose checks over this repo, and the tests of `link-skills`, `init`, `update`, `pnpm vendor`, and `dist/`.                                                             |
| `pnpm vendor add <name> <repo>`, `pnpm vendor update [<name>]` | Copies a repo into `vendor/<name>`, or replaces it with the newest upstream commit (`scripts/vendor.ts`).                                                                                  |
| `pnpm build`                                                   | Builds `dist/` with `tsconfig.build.json`. Commit `dist/` with the change to `src/`, because a git dependency uses it. `test/dist.test.ts` fails when `dist/` doesn't match a fresh build. |

## Rules for this repo

- Every file here is used by other repos, so a change changes them all on their next update. Keep rules generic: put a rule that only one repo needs in that repo's AGENTS.md.
- Keep each file usable from both a checkout and `node_modules`. Node runs the files in `src/` directly from a checkout, so relative imports in `src/` end in `.ts`, and `tsconfig.build.json` rewrites them to `.js` for `dist/`. Each module in `package.json` `exports` has a `src` condition for the checkout and `types` and `default` conditions for `dist/`.
- A host repo gets only the files that `files` in `package.json` lists, both as a copy and as a git dependency. A copy also has no `dist/`, so anything a host repo runs from a copy, such as a hook, runs the file in `src/` when `dist/` is missing. Add a new file or folder that a host needs to that list, and leave out docs, images, and tests that no skill or script reads.
- `src/oxlint.ts` imports no relative `.ts` files, because oxlint loads it on its own. It loads the bundled writing linter, `lint.mjs`, which Node runs as it is.
- `src/` may use `node:*` modules. These files run in Node at development time and never in a host repo's published code.
- Don't edit the files under `vendor/<name>`. Change them upstream, or keep a changed copy in `skills/`, and update the source with `pnpm vendor update`.
- When you add a check for a rule in writing.md or typescript.md, name the check in the rule.
- A package under `packages/` is for one tool, such as Alchemy. Make that tool a peer dependency of the package, and a dev dependency there for its tests, never a dependency of the root package. A host repo adds the package with `link:repo-defaults/packages/<name>`, so its `src/` files are run as they are, with no build. Keep the modules in its `exports` free of relative imports, so a host's tsconfig doesn't need `allowImportingTsExtensions` to type-check them. Say in its README which versions of the tool it was tested with.
- `hooks/` are POSIX shell scripts that call package scripts by their names in workflow.md, so they work in any repo. Put a repo's own commands in its package scripts, not in the hooks.
