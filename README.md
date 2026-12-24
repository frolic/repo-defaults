# repo-defaults

Writing rules, TypeScript style, config, checks, and agent skills to share across repos.

Include it as a copy committed at `repo-defaults/`, or as a git dependency. With the copy, every clone and every cloud agent session has the files. Neither needs a build step, and nothing is published to npm yet. To set up a repo, add it, run `node repo-defaults/src/init.ts`, and ask your agent to run the `setup-repo-defaults` skill. See [SETUP.md](SETUP.md) for the details.

## What's inside

**Rules for agents and people**

- [writing.md](writing.md): the short form of the writing rules, and rules for docs and pull requests. The `writing-standards` skill holds the full rules.
- [typescript.md](typescript.md): TypeScript style, API shape, comments, and file names.
- [principles.md](principles.md): how to design a change.
- [workflow.md](workflow.md): pull requests, which check runs where, and agent work.

**Config**

- `tsconfig/strict.json`: strict compiler options.
- `tsconfig/library.json`: `strict.json` plus declaration output, for a published library.
- `src/oxc.ts`: `fmt` and `lint` settings for `vite.config.ts`.
- `src/oxlint.ts`: six lint rules under `defaults/`: `comment-structure`, `import-extension`, `no-enum`, `optional-undefined`, `prefer-satisfies`, and `type-parameter-name`. `comment-structure` warns on a comment whose sentence structure scores as agent prose in the writing-standards linter.

**Checks and commands**

- `src/prose.ts`: finds a made-up actor, a missing serial comma, ruled-out words, and a package name in a code span, and counts a doc's words for a length cap.
- `check-commit-message`: runs two of those checks on a commit message.
- `link-skills`: links skills and agents into `.claude/` and `.agents/`.
- `init-repo-defaults`: does the setup steps that need no judgment.
- `hooks/`: pre-commit, pre-push, and commit-msg hooks that run a repo's `check:staged`, `check`, and `test:changed` scripts.

**Templates**

- `templates/github/workflows/`: a Checks workflow for `main` and the merge queue, and a Full suite workflow for releases.
- `templates/github/pr-buttons.yml`: pull request buttons that run the full suite and deploy a preview.
- `templates/claude/settings.json`: permission rules, so Claude Code refuses to start CI runs or skip hooks.

**Packages**

- `packages/alchemy`: helpers for repos that deploy with Alchemy, with Alchemy and Effect as peer dependencies. Its drift report prints each attribute that differs from the last deploy. You add it with a `link:` dependency on the folder in your copy or submodule, as its [README](packages/alchemy/README.md) shows.

**Skills**

- `skills/`: `staff-engineer`, `setup-repo-defaults`, `writing-standards`, `pr-review`, `codebase-review`, and `walkthrough`. `staff-engineer` holds the playbook for each kind of task, and the "Starting a task" section of workflow.md lists when to use each principle skill.
- `vendor/`: whole skill sets from [pstack](https://github.com/cursor/plugins/tree/main/pstack), [Matt Pocock](https://github.com/mattpocock/skills), and [HumanLayer](https://github.com/humanlayer/skills), copied unchanged by `pnpm vendor`.
- `vendor.json`: where each set comes from, its upstream commit, and the skills linked by default.

## Use writing-standards in every session

You can also install the `writing-standards` skill as a Claude Code plugin, so Claude Code loads it in every project on your machine, not only in repos that include repo-defaults:

```sh
claude plugin marketplace add frolic/repo-defaults
claude plugin install writing-standards@repo-defaults
```

Turn on auto-update for the marketplace in `/plugin`, under Marketplaces, to get new commits. Cloud sessions don't load plugins. They load the skills saved to your claude.ai account, so save the skill there too. Its linter is one file that needs only Node. When the rule book and the linter aren't next to its SKILL.md, your agent downloads them from this repo.

## Change the defaults

With the copy:

1. Change repo-defaults in a clone of this repo, on a branch, and push it.
2. Try it in your repo with `node repo-defaults/src/update.ts <branch>`, which makes one commit, then remove that commit with `git reset --hard HEAD~1`.
3. Merge the change here, and run `pnpm repo-defaults:update` in each repo that uses it.

With the git dependency, push the change here and run `pnpm update repo-defaults` in your repo.

## Vendor skills

```sh
pnpm vendor add <name> <repo-url>          # whole repo
pnpm vendor add <name> <repo-url> --path <dir>  # one directory
pnpm vendor update                          # every source
pnpm vendor update <name>                   # one source
```

Each command makes one commit for each source. The commit replaces `vendor/<name>` with the upstream files and records the source and its commit in `vendor.json`. Run it with a clean working tree. `add` takes `--ref` for a branch other than `main`.

To link a vendored skill by default, add its path to that source's `link.skills` in `vendor.json`. Don't edit files under `vendor/<name>`, so each update applies cleanly. A host repo gets only the vendored folders that `files` in package.json lists, so add a new source's skill folder there.

## Development

```sh
pnpm install
pnpm test
pnpm check
pnpm check:types
```

Node 24 or later runs the TypeScript files directly. See [AGENTS.md](AGENTS.md) for the layout.

## License

MIT. Each repo in `vendor/` keeps its own license.
