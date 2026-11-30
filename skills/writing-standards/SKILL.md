---
name: writing-standards
description: Writes and reviews prose so it reads clearly and without AI slop, with rules for word choice and sentence structure and a structure linter. Use when drafting or editing docs, READMEs, comments, commit messages, pull requests, or specs, for "prose review" or "review the writing", and before finishing a change that adds or edits prose.
---

# Writing standards

The goal is clear writing without the habits of agent prose. Agent prose differs from human prose in its words, and even more in how its sentences are built. The skill has three parts:

- [words.md](words.md): rules for word choice, with a table of sentences to avoid.
- [rulebook.md](rulebook.md): rules for sentence structure, with the human and agent rates they come from.
- `linter/lint.mjs`: a structure linter for the rules it can check without a full parser.

This skill lives in `skills/writing-standards/` of the public repo frolic/repo-defaults. If a file it names isn't next to this SKILL.md, download it from `https://raw.githubusercontent.com/frolic/repo-defaults/main/skills/writing-standards/` to a temporary folder, at the same path, and use that copy.

## Workflow

The workflow has three passes. You follow every rule while you write. Then the linter checks the rules it can see, and a review checks the rest.

### 1. Write

Follow words.md and these structure rules while you draft:

- Put the verb in the first few words, after a short subject (S1, S2).
- Write one main clause per sentence. Make a reason or a purpose a subordinate clause (S3, P1).
- Put long objects and new information at the end (S4, S6).
- Say what happens in a specific case, often with "if", not the rule for a class of things (S7).
- Write from general to specific, so that the reader can stop at any point and still know the whole change (H1 to H5). Open with a short, plain sentence. Give plain context before the first API name, file, or number. Keep most sentences at the level of behaviour, keep side detail out of parentheses, and keep list items short.
- Leave out details the reader can assume (G1).

### 2. Lint

The linter is the first check. It catches S1, S2 (relative-clause form), S3, S5, S7, H1 to H5, and C1. It is one file that needs only Node. Save the draft to a file and run:

```sh
node ${CLAUDE_SKILL_DIR}/linter/lint.mjs path/to/draft.md
```

Use `-` instead of a path to read from stdin, `--json` for machine-readable output, and `--keep-template` to also check the PR template sections (Change type, Test plan, Release notes, Code changes, How to revert), which are skipped by default.

Rewrite only the flagged sentences, using the fix for each rule in the rule book. Keep the meaning, the facts, and the code names. Run the linter again, and stop when the score is under the limit. Don't try to clear every flag.

### 3. Review

The review covers what the linter can't see: the rules in words.md, and S2 for subjects without a relative clause, S4, S6, P1, and G1. Give it to a separate agent with read-only instructions, because the writer added each detail on purpose and tends to keep it. If you can't start an agent, do the pass yourself and read the text as a new reader.

To review a change, collect the prose it adds or edits. Diff it against its base branch, usually `main`, and include uncommitted edits (`git diff main...HEAD` and `git diff`). Keep the prose: Markdown files, comments in code, the commit messages on the branch, and the PR title and body if they exist. Skip generated tables. Label each passage with its `file:line`, or with `commit <sha>` or `PR body`. If no prose is left, say so and stop.

Give the reviewer words.md, rulebook.md, any writing rules the repo's own `AGENTS.md` adds, and the prose. Don't paste the code or the rest of the diff: the reviewer opens the code around a comment only to find its actor, so it reads the prose as a reader of the docs does. Add these instructions verbatim:

> For each sentence that breaks a rule or matches a row of the table in words.md, give the file:line; the sentence; the rule or row it breaks; and a rewrite in plain words. A rewrite keeps every fact and reason. Report at most twenty sentences, worst first. Do not edit files.
>
> Check the structure of each sentence before its words. A rewrite that keeps the original sentence's shape and only replaces words is not a fix. When the actor matters and the sentence hides it, make the actor the subject. Rewrite clauses in an unnatural order the way a person would say them.
>
> Flag every sentence built around a made-up actor, such as "an app that supports older browsers adds its own", including in commit messages and the PR title and body. Rewrite it to talk to the reader or to name the real thing that acts.
>
> Do the deletion test. In every sentence, find each clause or phrase attached to a noun: a relative clause, a participle, an appositive, or a parenthesis. Delete it and ask what the reader loses. If the reader would assume the detail anyway, cut it, unless it is the point of the sentence or a surprise.

Then read each finding. Dismiss a rewrite that drops a fact or a reason, or reads worse than the original. When a rewrite keeps the original shape and only swaps words, write the sentence again from scratch. Apply the rest, and run the linter again.

## Rules for rewriting

- Don't cut sentences into fragments to pass. The rhythm rule (C1) fails when short fragments sit next to long sentences.
- Don't change quoted text, code, API names, or release-note lines that a template requires.
- If a rule conflicts with what the user asked for, follow the user and say which rule you broke.
- A flag is a hint. If a flagged sentence is already the clearest way to say it, keep it.

## Adding examples and rules

Make these changes in a clone of frolic/repo-defaults. When a review finds a pattern about words that no row of the table in words.md covers, add a row with the original sentence and the rewrite. An example shows a pattern more clearly than a rule does.

For sentence structure, `linter/examples.json` holds real sentences with the result a reviewer expects. `linter/corpus/` holds 800 human sentences (2025 docs and 2024 PRs) and 800 sentences from agent-marked 2026 PRs. `pnpm test` runs both against `linter/lint.ts`.

When a sentence reads like an agent wrote it and the linter passes it:

1. Add the sentence to `examples.json` as written, with `expect`, `source`, and a `note`. Add a reviewer rewrite as a `pass` example if you have one.
2. If the linter can't catch it yet, add `todo` with the reason. The tests then leave the example out.
3. Find the structure behind it. If a structure separates the corpus files (steps 4 and 5), add a linter check. If no structure does, as with G1, add a reviewer rule to the rule book and a step to the review pass. Either way, add guidance to the write pass.
4. To fix the linter, describe the structure, not the words. Name the clause roles, positions, and word classes ("a relative clause inside the subject", "an indefinite determiner heads the subject"). Don't match content words such as "names" or "error": a word list only catches the sentences you already have.
5. Measure the new check on both corpus files. Keep it only if it flags agent sentences at least twice as often as human sentences. `test/writingStandards.test.ts` enforces this for every per-sentence rule.
6. Add the rule to `rulebook.md` with its human and agent rates and a before and after example, then remove the `todo`.
7. Run `pnpm build:lint` to rebuild `lint.mjs`, the bundle of `lint.ts` and its dependencies. The test fails when `lint.mjs` is stale.

Keep the corpus files as a fixed sample. If you replace them, measure every rule again.

## Changing the limits

`linter/rules.json` holds the human baseline for each scored measure and the score limit. The values come from the tldraw docs at commit `366895a` (31 December 2025) and from tldraw/tldraw PRs opened in 2024. To change a limit, measure it again on human text. Don't tune it against the draft you are checking. Rebuild `lint.mjs` after a change, because the bundle includes the limits.
