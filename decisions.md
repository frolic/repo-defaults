# Decisions

Choices made in this repo, with the options considered and the reason for each. Newest first.

## Packages for one tool live in `packages/`, and a host links them from its copy

- **Options:** a template that each repo copies and edits; a package in `packages/` that a host adds with `link:`; a pnpm workspace entry in the host for `repo-defaults/packages/*`; a package published to npm.
- **Trade-offs:** a template is edited in each repo, so a fix has to be made in each copy. A workspace entry installs the package's dev dependencies in the host as well, and makes a repo with no workspace into one. A published package needs an npm scope, a release step, and a version bump for each fix. With `link:`, three lines are added to the host's lockfile, the package's own `node_modules` is never installed, and its peer dependencies are found in the host's `node_modules`, because the folder is inside the host. A `link:` isn't checked against the peer ranges, and a host without the folder gets an empty link, with no install error.
- **Chosen:** `link:repo-defaults/packages/<name>`, which works the same for a copy and a submodule. The tool is a peer dependency, so the root package and the other hosts never install it. The first package, `packages/alchemy`, holds the drift report, which was written against alchemy 2.0.0-beta.87 and reads its beta internals.

## The actor check skips short table labels, verbs in link text, and roles read as verbs, but not every table cell

- **Options:** skip every table cell and every link text; skip only what spaCy misreads; keep the check as it is, with an `actor-ok` note on each false finding.
- **Trade-offs:** on 42 docs of one repo from before its prose was rewritten, 7,409 of 14,090 actor findings are in table cells, and nearly all of a sample of 45 are real, so without the cells you'd lose half of the check. With the narrow rules, 86 findings are gone, and nearly all of them are labels or misread nouns. A few real ones of up to three words, such as "Storage sees", are lost too.
- **Chosen:** the narrow rules, in `actors.py`. A cell of up to three words with no period is a label. A verb inside a link's text isn't flagged, but the link is still the subject of a verb after it. A verb that is itself a word in `people` is a noun, such as `lead` in "the project lead chooses".

## The actor check keeps spaCy, caches each paragraph's findings, and installs spaCy itself

- **Options:** move the check to an npm library (compromise, wink-nlp, or en-parse); keep spaCy, cache its findings, and have the check install it; run an npm check locally and spaCy only in CI.
- **Trade-offs:** in one repo of 232,000 words, the check took 24 s on each push, 22 s of it in spaCy's parse, and it failed in each fresh container until someone installed spaCy. No npm library has a dependency parse at spaCy's accuracy. wink-nlp tags "stores" in "The host stores the data" as a noun, and en-parse says it is an experiment. A subject finder on compromise's tags took 6 s, found 75% of spaCy's findings on 200,000 words of other docs, and flagged 2,640 sentences in the repo that spaCy passes. With npm locally and spaCy in CI, the missed findings would reach the main branch.
- **Chosen:** `actors.py` keeps the findings of each paragraph in `node_modules/.cache/repo-defaults/actors.json`, keyed by its text, and loads spaCy only for paragraphs it hasn't seen. It parses a batch of 500 paragraphs or more in up to 4 processes. When `PYTHON` isn't set, `checkActors` uses only pinned spaCy and its model, in a virtual environment in `~/.cache/repo-defaults`, which it installs in about 10 s on the first run. The environment is renamed into place only after pip ends, so a stopped install leaves nothing half built. In that repo, a first run in a fresh container takes 22 s with the install, a run with a full cache takes 2 s, and a run after an edit to one paragraph takes 3 s. On the 200,000 words, the findings are the same as before, with the cache empty and with it full.

## Code is checked for made-up actors too, a thing after "by" is flagged, and a role for a thing is not a person

- **Options:** for code, check nothing, check comments only, or check comments and the strings with a sentence in them. For the passive, leave each passive alone, or flag a thing after "by".
- **Trade-offs:** the project lead found made-up actors in test names and error messages, so with comments only, we miss them. With strings, a string of four words or more is read as a sentence, except code and import paths. In a test name in the imperative ("stores the head on the host"), there is no subject, so it isn't flagged. A passive with a thing after "by" ("read by a query") has the same shape as a thing as the subject. A bare singular noun after "by" ("sorted by key", "by default") is a manner, so it isn't flagged.
- **Chosen:** in a `.ts` or `.tsx` file, `checkActors` reads each comment, without its `@example` and the names after tags, and each string with a sentence in it, and gives the source line of each finding. A thing after "by" is a `made-up-actor` finding. Committer, reader, writer, operator, and sender are no longer default people, because each can name a device, a stream, or a symbol; team and agent are kept. To keep a line in code, put `// actor-ok: reason` on it.

## In the actor check, no thing is the subject of an action, and no verb list is kept

- **Options:** keep the list of verbs a thing may do and the rule for passives with no doer; flag every action with a thing as its subject, and no passive.
- **Trade-offs:** with a verb list, we decide which words are allowed for a thing, and the project lead asked for a rule on sentence shape, not on words. With no list, "the host stores each write" and "your device downloads only that view's data" fail too, and the writer rewrites them as "each write is stored on the host" or with "you" as the subject. A passive with no doer is the shape the project lead asked for ("data is stored on the host"), so each passive is left alone, and a passive with a hidden person is caught only in review.
- **Chosen:** in place of the verb list and the agentless-passive rule in the entry below, `checkActors` flags each active lexical verb whose subject isn't a person, and "have" and "hold" are lexical verbs too. A person is a pronoun such as "you", a word in `people`, a name that spaCy tags as a person or as a company, or a "whoever" clause. A copula such as "a page is 4 KiB" is not an action. The `verbs` option is removed, and agent, owner, member, and joiner are among the default people.

## The actor check parses sentences with spaCy, and fails when spaCy is missing

- **Options:** a word list in `src/prose.ts`; a part-of-speech tagger in JavaScript, such as compromise; spaCy's dependency parse in Python.
- **Trade-offs:** a word list can't tell "the server refuses" from "the server stores", and a tagger finds the verb but not its subject. spaCy's parse gives each verb its subject, its passive auxiliary, and its agent, but each machine that runs the check needs Python, spaCy, and the `en_core_web_sm` model.
- **Chosen:** `checkActors` in `src/actors.ts` runs `src/actors.py`, and throws with the install commands when Python, spaCy, or the model is missing, so a repo never passes the check without running it. A conjoined verb takes the subject of the verb it joins, a relative clause takes the noun it describes, and a clausal subject counts as a person when its own subject is one. The list of verbs a thing may do adds download, upload, fetch, and receive to the prototype's list, because "your device downloads only that view's data" names the literal act.

## One writing skill, and writing.md keeps only the short form

- **Options:** keep writing.md, prose-review, and writing-standards side by side; merge them into one skill and delete writing.md; merge them into one skill and keep a short writing.md.
- **Trade-offs:** all three aim at clear writing without the habits of agent prose. Two review skills split one review, and their rules disagreed: writing.md asked for varied sentence lengths and a cause and its effect in one sentence, which the rule book's C1 and S3 flag. Host repos import writing.md into CLAUDE.md, so it is the only text that every session and subagent reads, and the prose checks and `check-commit-message` name it. It also cost every session about 2,700 words, most of them in the table, which only a review uses.
- **Chosen:** the word rules and the table move to `skills/writing-standards/words.md`, prose-review's review pass moves into writing-standards, and prose-review is removed. The tells and Global English rules from pstack's `unslop` and `technical-writing` that words.md lacked move into it, and those two skills are no longer linked by default; technical-writing's "mix sentence lengths" disagreed with C1. writing.md keeps about 600 words: the short form of the rules; the rules for docs and pull requests; and a pointer to the skill. The two rules that disagreed now follow the rule book.

## The writing linter runs on comments as a warning

- **Options:** no lint rule; a rule that reports each flagged sentence; a rule that scores each comment as a document.
- **Trade-offs:** measured on the comments in two packages of a large, mostly human-written TypeScript codebase, 30 to 33% of sentences get at least one per-sentence flag, so a warning per sentence would bury the real cases. Only comments of four or more sentences get a score, about 3% of comments there, and about a third of those fail. In this repo's own `src/`, which agents wrote, 7 of 10 such comments fail. The failing comments in the large codebase that we read were agent-written. The human limit comes from docs and PR descriptions, not comments, so it may be strict for comments.
- **Chosen:** `defaults/comment-structure` scores each comment, with consecutive line comments joined and JSDoc tags left out, and warns when the score is above the limit. It stays a warning until it has run on more host repos.

## writing-standards ships as a plugin, and its linter as one bundled file

- **Options:** keep the skill only in `skills/`, where repos that include repo-defaults get it; add a plugin marketplace to this repo; a separate repo for the plugin. For the linter, which needs compromise: run it with the package installed; bundle it into one file; drop the linter.
- **Trade-offs:** a skill in `skills/` loads only in host repos. A user-scope plugin loads in every local project, and a marketplace here needs no second repo. Measured with `claude plugin details`: a plugin entry with `"source": "./"` and `"skills": ["./skills/writing-standards"]` loads only that skill, not the rest of `skills/`, though the install copies the whole repo. Cloud sessions load neither plugins nor `~/.claude/skills`, only the skills saved to the claude.ai account, and an account skill holds only its SKILL.md. A plugin install has no `node_modules`, so the linter can't import compromise there. The bundle with compromise and the limits is about 350 KB.
- **Chosen:** the marketplace in `.claude-plugin/marketplace.json`, and `linter/lint.mjs` built by `pnpm build:lint` and committed, like `dist/`. `test/writingStandards.test.ts` fails when it doesn't match a fresh build. SKILL.md downloads the rule book and the linter from `main` when they aren't next to it, so the same SKILL.md works as an account skill in cloud sessions.

## Every task starts with the staff-engineer skill, and workflow.md holds the principle triggers

- **Options:** leave the principle skills to trigger on their own descriptions; link pstack's `poteto-mode`; write a playbook skill here and name it in workflow.md; also put the triggers table in workflow.md, which every host imports into CLAUDE.md.
- **Trade-offs:** a skill is loaded only when the agent decides to load it, so a principle with a vague description, such as "apply when integrating a new requirement", rarely runs. `poteto-mode` routes through Cursor's tools and models, and its rules on asking before acting differ from ours, as the entry on the slash-command flag says. A line in workflow.md is always in context, and a subagent reads it too, but a long table there costs every session about 1,000 tokens. Measured in a host repo with `claude -p` on one feature request ("invite links should be able to expire, plan it and don't edit"), two runs for each setup: with the skill and the table, both runs loaded the skill, stated the goal and the smallest change, and deferred an additive part as "not yet", and one of them also compared two options in a table and named the principle that changed a choice. Without them, neither run loaded a skill, stated the smallest change, or marked a part as "not yet", though both read the code and raised the main alternative. The runs with the skill cost $0.87 and $0.88, and those without cost $0.72 and $0.79. Two runs for each setup is a small sample.
- **Chosen:** the playbook skill and the triggers table in workflow.md. The skill links the pstack skills its playbooks use that weren't linked: `figure-it-out`, `in-your-own-words`, `sharpen`, `why`, and the build-the-lever, experience-first, guard-the-context-window, idempotent-operations, and shared-state principles. `arena` stays unlinked, because it picks its runners from Cursor's model settings, and the playbooks don't route work through `figure-it-out`, which reads `poteto-mode`: work across several pull requests starts as a plan in `docs/proposals/`, as workflow.md already says. Look at this again if the table grows past about 20 rows, or if Claude Code starts loading a skill from a rule in CLAUDE.md.

## A repo commits a copy of repo-defaults, not a submodule

- **Options:** keep the submodule and fetch it in a cloud environment's setup script; keep it and fetch it from a Claude Code session hook in the repo; a git subtree; a plain copy that an update replaces; the git dependency.
- **Trade-offs:** a submodule is empty in a plain clone. A cloud agent session clones each repo without its submodules and starts Claude Code in the folder above the repos, so the repo's own session hooks never run there. With an empty folder, the `@repo-defaults/*.md` imports in CLAUDE.md load nothing and every skill link is broken. Measured with probe repos and `claude -p`: when a session hook fills the folder, the skills load but the imports don't, because Claude Code reads CLAUDE.md before the hook runs. A setup script works, but each person and each environment has to add it. The git dependency has the same gap until `pnpm install` runs. `git subtree pull --squash` fails with "was never added" after a squash merge or in a shallow clone, because it reads metadata from the commit that added the subtree. A plain copy needs no history: the update deletes the folder and reads the new tree into it. The whole of repo-defaults is about 8 MB, almost all of it the vendored repos' docs, images, and test fixtures.
- **Chosen:** the plain copy. `src/update.ts` replaces it with the newest `main` and links the skills again in one commit, init adds it as the `repo-defaults:update` script and reports a submodule, and SETUP.md says how to move off one. The copy holds only the files that package.json `files` lists, the same ones a git dependency installs, which is about 1.4 MB. It leaves out `dist/`, which only a git dependency runs: many repos ignore `dist/`, and lint-staged failed to stage the copy's `dist/` files again in a repo that ignores it. One list then decides what both kinds of host get, and `files` already uses the patterns npm and pnpm read. Look at this again if Claude Code starts running a repo's hooks or fetching submodules before it reads CLAUDE.md.

## link-skills writes a folder without the slash-command flag for each skill that sets it

- **Options:** link the vendored skills as they are; edit the flag in `vendor/`; install the Claude Code port of pstack, which drops the flag; keep copies without the flag in this repo and link those; write the copy in the host repo when linking.
- **Trade-offs:** pstack sets `disable-model-invocation: true` on every skill, so Claude Code leaves the skill out of the list the agent picks from, and a linked pstack skill runs only when a person types its name. Measured: of two otherwise identical skills, an agent listed only the one without the flag. An edit in `vendor/` conflicts with each update. The port routes every task through its own poteto-mode, whose rules on asking before acting differ from ours, and it is weeks behind upstream pstack. Copies kept here need a staleness test, and their links to `vendor/` are dropped from the tarball that pnpm installs for the git dependency. A folder written in the host repo has none of these problems, and costs one small SKILL.md for each linked skill.
- **Chosen:** for a skill with the flag, link-skills writes a folder in the host repo with the SKILL.md minus that line, a link to each of the skill's other files, and a `.link-skills` marker, so the next run replaces it and a skill the repo keeps as its own folder is left alone. The folder is written under `.agents/skills/`, and `.claude/skills/` links to it: a host's pre-commit formatter rewrote the frontmatter of a folder written under `.claude/`, so each later run changed it back, and the `fmt` settings already ignore `.agents/`. link-skills also deletes a link into repo-defaults whose skill is gone. With this change, each linked pstack skill's description is loaded into every session, as the entry on vendoring says. The principles that host docs restate are linked too: attack the premise, exhaust the design space, never block on the human, and outcome-oriented execution.

## oxfmt formats Markdown and package.json, and doesn't sort package.json

- **Options:** leave Markdown and package.json unformatted; format both with oxfmt's default, which sorts the keys of package.json; format both with `sortPackageJson: false`.
- **Trade-offs:** formatted Markdown keeps tables aligned, which matters in a repo whose docs are mostly tables. zile publishes only the package.json fields after its `[!start-pkg]` key. oxfmt's sort moves that key to the end, so zile would publish no fields at all, and oxfmt has no option to sort only on each side of a key: `sortPackageJson` takes only `sortScripts`.
- **Chosen:** format both, with `sortPackageJson: false`. Keys stay in the order they were written, and oxfmt still fixes indentation and line breaks. `test/fmt.test.ts` runs oxfmt with these settings on a zile package.json and on Markdown.

## CI runs only on `main` and in the merge queue

- **Options:** run every check on each pull request; run checks in git hooks and CI only on `main` and the merge queue; no CI at all.
- **Trade-offs:** CI minutes cost money, and an agent that pushes often can start dozens of runs a day on its branches. The pre-commit and pre-push hooks catch most failures before a push, on the machine that made the change, but they test only what the diff affects. A merge queue runs the default suite before a change reaches `main`, so `main` stays green without a run per push. The full suite, with slow and end-to-end tests, takes too long for every merge.
- **Chosen:** hooks run `check:staged` on commit and `check` and `test:changed` on push. CI runs `check` and `test` on `main`, in the merge queue, and by hand, and `test:full` runs by hand or before a release. The hooks call package scripts instead of commands, so each repo picks its own tools. `templates/claude/settings.json` denies starting or re-running a CI job and passing `--no-verify`.

## Pull request previews are deployed only by hand

- **Options:** deploy a preview on each push to a pull request; deploy one when a person starts the deploy workflow on the branch; no previews.
- **Trade-offs:** a preview on each push costs a deploy and CI minutes for every push, and most pushes from an agent are never looked at. A preview by hand costs a click, and the workflow has to find the pull request from the branch, because `workflow_dispatch` doesn't carry a pull request number. Either way, the preview's stage has to be torn down when the pull request closes.
- **Chosen:** the deploy workflow takes `workflow_dispatch` on the pull request's branch and deploys to the open pull request's `pr-<number>` stage, and the same workflow tears it down on `pull_request: closed`. `templates/github/pr-buttons.yml` defines a button for it that the GitHub PR Buttons extension shows on the pull request page.

## Semicolons, 100 columns, and annotations on empty collections

- **Options:** semicolons and a 100-column width, or no semicolons and 120 columns; let `prefer-satisfies` allow an annotation on an empty collection (`const chunks: Uint8Array[] = []`), or require a type argument (`new Array<Change>()`) with no exceptions; one tsconfig preset with `nodenext`, or a second one for bundlers.
- **Trade-offs:** the two repos these rules came from split on each of these. The newer conventions are the ones with semicolons, 100 columns, the annotation exceptions, and `nodenext`, and the other repo is moving to them.
- **Chosen:** semicolons, 100 columns, the exceptions in `prefer-satisfies`, and the one `nodenext` preset. A repo can still override `fmt.semi` and `fmt.printWidth` after spreading `fmt`.

## Other repos' skills are vendored as a copy that a script replaces

- **Options:** copy the files by hand and record the commit; a git submodule per repo; git subtree; a script that replaces the copy.
- **Trade-offs:** a hand copy is slow to update and easy to get wrong. GitHub's tarballs leave out submodules, so a git dependency on this repo would install empty `vendor/` folders, and a host repo that copies this one would get empty folders too. git subtree stores ordinary files, but `git subtree pull --squash` reads the commit that added the subtree, and a squash merge of the pull request that updates it leaves no such commit, so the next pull fails or conflicts. Copying only cursor/plugins' `pstack/` keeps the other plugins in that repo out of this one.
- **Chosen:** `pnpm vendor` fetches the upstream commit, replaces `vendor/<name>` with its tree, or with one directory of it, and records the source and the commit in `vendor.json`, in one commit. It reads no history, so squash merges are safe. Every skill in a source is vendored, and `link-skills` links only the ones in `vendor.json`'s `link` lists, plus any named on its command line, because each linked skill's description is loaded into every session.

## The built JavaScript in `dist/` is committed

- **Options:** ship only TypeScript; build `dist/` in a `prepare` script when pnpm installs the git dependency; commit `dist/`.
- **Trade-offs:** Node runs TypeScript directly from a checkout, so a submodule needs no build. Node refuses to strip types from a file under `node_modules`, so a git dependency needs JavaScript. pnpm 11 runs a git dependency's `prepare` only if `allowBuilds` lists the package by its tarball URL, which changes with every commit, so each update would need a config change. A committed `dist/` can drift from its source.
- **Chosen:** commit `dist/`, built with `rewriteRelativeImportExtensions` so the `.ts` imports in `src/` become `.js`. `test/dist.test.ts` builds into a temporary directory and fails if the output differs from `dist/`.

## The oxlint rules use the `defaults/` prefix

- **Options:** `repo-defaults/`; `defaults/`.
- **Trade-offs:** `repo-defaults/` is long in every rule name and `oxlint-disable` comment.
- **Chosen:** `defaults/`. A repo that adds its own rules uses its own prefix.

## Only rules that don't depend on what a repo builds are here

- **Options:** include rules about a repo's packages, runtimes, and test layout; include only rules that any TypeScript repo can follow.
- **Trade-offs:** rules such as "use only the WinterTC API" or "each entry point is a file in `src/exports/`" only make sense in one kind of repo. Writing rules and TypeScript style don't depend on what the repo builds.
- **Chosen:** writing.md and typescript.md hold only the general rules. A repo keeps its own rules in its AGENTS.md.

## The writing linter is measured with uphill

- **Options:** only the pass/fail gate in `test/writingStandards.test.ts`; continuous metrics with uphill.
- **Trade-offs:** the gate shows whether a rule separates the corpus files by 2x, but not by how much, and not how often it flags human text. uphill adds a dev dependency and a config in `.agents/uphill/`.
- **Chosen:** uphill, with the `linter` category in `.agents/uphill/uphill.yaml`. The metric script imports `lint.ts`, so a run takes about 2 seconds. Other categories can share the config.

## The writing skill is measured on cached drafts

- **Options:** judge the skill by hand on real PRs; generate drafts on every uphill run; generate drafts once for each version of the skill and score the cached drafts.
- **Trade-offs:** drafts cost model calls and take minutes. Two runs of the same skill also differ. With cached drafts, `uphill` runs fast and gives the same score each time. After each change to the skill, someone must generate the drafts again. The drafts stay out of git, because anyone can generate them again and 4 runs were already 1.6 MB.
- **Chosen:** `.agents/uphill/drafts/generate.ts` writes and judges 4 drafts for each of 13 tasks, and stores them under a hash of the skill files. `.agents/uphill/metrics/drafts.ts` scores them without a model. Facts kept, code names kept, and length are guard metrics. They stop a climb that wins by cutting facts.
