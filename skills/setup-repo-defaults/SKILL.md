---
name: setup-repo-defaults
description: Set up a repo to use repo-defaults, or check that a repo's setup is complete. Use when someone asks to set up, add, or adopt repo-defaults, or after repo-defaults is added as a copy or a git dependency. Also use it to move a repo off a repo-defaults submodule, or when its skills or rules don't load in a fresh clone or a cloud session.
---

# Set up repo-defaults

repo-defaults holds shared rules, config, checks, and skills. Follow this skill to add them to the repo in the current directory. Every step is also in `SETUP.md` in repo-defaults, to do by hand. Here you run the steps that need no judgment with one command, then do the merges that need judgment yourself.

## Step 1, Add repo-defaults

If neither `repo-defaults/` nor `node_modules/repo-defaults` exists, commit a copy:

```sh
git fetch --depth=1 https://github.com/frolic/repo-defaults main
git read-tree --prefix=repo-defaults/ -u FETCH_HEAD
node repo-defaults/src/update.ts
```

The update script keeps only the files that repo-defaults' package.json `files` lists, and commits them.

Use the copy unless the person asks for the git dependency. Its files are committed, so every clone has them, and so does a cloud agent session, which loads CLAUDE.md and the skills before any setup could run.

If `git ls-files --stage repo-defaults` prints mode `160000`, repo-defaults is a submodule, and it is empty in a plain clone or a cloud session. Move it to a copy with the commands in `SETUP.md` under "Moving from a submodule", and remove `submodules: true` from the repo's `actions/checkout` steps.

## Step 2, Run init

Run `node repo-defaults/src/init.ts` from the repo root, or `pnpm exec init-repo-defaults` for the git dependency. It updates CLAUDE.md and AGENTS.md; links the skills; points `core.hooksPath` at the shared git hooks and adds a `prepare` script that sets it in each clone, unless the repo installs its hooks with simple-git-hooks, husky, or lefthook; writes `.claude/settings.json`; and creates a tsconfig.json if the repo has none. It prints what it did and what is left. Do each item it lists as left, by the steps below.

## Step 3, Merge the config

- **Format and lint.** If the repo has `vite.config.ts`, import `fmt` and `lint` from repo-defaults (`./repo-defaults/src/oxc.ts` or `repo-defaults/oxc`) and spread them under the repo's own settings, following the example in `SETUP.md`. If the repo uses `.oxlintrc.json` and `.oxfmtrc.json` instead, copy the values from `src/oxc.ts` into them, and add the plugin path from `lint.jsPlugins`. Keep the repo's own rules and overrides after the shared ones, so they override them.
- **tsconfig.** Make the repo's base tsconfig extend the strict preset, and keep the repo's own `target`, `lib`, `module`, and `moduleResolution`. Remove each option the preset already sets to the same value.
- **Hooks.** If the repo installs its hooks with simple-git-hooks, husky, or lefthook, init doesn't set `core.hooksPath` or add a `prepare` script (see SETUP.md), and undoes both if an earlier run set them. Call `sh repo-defaults/hooks/<name>` from each hook the tool installs, and keep any hook the repo already runs, such as `git lfs pre-push "$@"`. If the repo already has git hooks, init leaves them alone. Merge them into the shared ones: either call the repo's checks from package scripts and switch to `core.hooksPath`, or call `repo-defaults/hooks/<name>` from the repo's own hook.
- **Scripts.** The hooks and CI call these package scripts, and skip one the repo doesn't have. Add each one init lists as missing, using the repo's own tools:
  - `check:staged`: format and lint the staged files, such as `vp staged` or `lint-staged`.
  - `check`: format check, lint, and type-check without fixing.
  - `test:changed`: the tests the diff from `origin/main` affects, such as `vitest run --changed origin/main`.
  - `test`: the default suite that CI runs on `main`.
  - `test:full`: everything, including the slow tests that `test` leaves out.
- **Agent settings.** If the repo already had `.claude/settings.json`, add the `deny` rules from `templates/claude/settings.json` to it.
- **Prose test.** Add a test that runs `check` from `src/prose.ts` over the repo's Markdown and source, following the example in `SETUP.md`. Skip `repo-defaults/`, `vendor/`, and generated files.
- **CI.** Copy `templates/github/workflows/` into `.github/workflows/`. If the repo already has workflows, change their triggers to `push` on `main`, `merge_group`, and `workflow_dispatch`, and drop `pull_request`. Don't start a CI run to try it.
  - **Merge queue.** Run `gh api repos/<owner>/<repo>/rules/branches/main --jq '.[].type'`. The list covers rulesets only, so if `merge_queue` isn't in it, also check the branch protection rule for `main` on the Branches page under the repo's Settings. Without a merge queue, `merge_group` never fires, and a pull request reaches `main` without a CI run. Tell the person to add a ruleset for `main` with a merge queue that requires the Checks job, and link to the Rules page under the repo's Settings. Don't create the ruleset yourself.
  - **Deploys.** A workflow that runs on `merge_group` must not deploy: skip each deploy step with `if: github.event_name != 'merge_group'`, because a change in the queue isn't on `main` yet.
  - **Previews.** If a workflow deploys a preview of each pull request on `pull_request`, change it to `workflow_dispatch` on the pull request's branch, as described in workflow.md. Keep a `pull_request: closed` trigger that tears down the preview. Copy `templates/github/pr-buttons.yml` to `.github/pr-buttons.yml`, uncomment its Deploy PR preview button, and set its `workflow` to the deploy workflow's file name.

## Step 4, Find the conflicts

Read the repo's CLAUDE.md, AGENTS.md, and contributing docs, and compare each rule with the repo-defaults rule files. For each difference, decide which kind it is:

- **Repeat.** A rule in the repo's file is now also in repo-defaults. Delete it from the repo's file, because Claude Code loads it through the import.
- **Repo-specific.** The rule only makes sense in this repo. Keep it.
- **Conflict.** The two rules differ, such as on semicolons or line width. Don't pick one. List it for the person.

Then run the repo's format, lint, type check, and tests. A new lint finding is expected where the shared rules are stricter. Count the findings for each rule, and fix them only if the person asks, because the fixes can touch many files.

## Step 5, Check from a fresh clone

Commit the setup, clone the repo into a temporary folder, and run the checks in `SETUP.md` step 11 there: `repo-defaults/` holds files, not a submodule; no skill link is broken; and `claude -p` lists the pstack principles. A check that passes only in your own clone doesn't count, because your clone may have files that a new one doesn't.

## Step 6, Report

Reply with what was set up, the result of each check from the fresh clone, the conflicts with a recommendation for each, and the count of new lint findings for each rule. Commit the setup as one change, separate from any lint fixes.
