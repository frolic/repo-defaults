---
name: writing-standards
description: Writes and reviews prose so it reads clearly and without AI slop, with rules for word choice and sentence structure and a structure linter. Use when drafting or editing docs, READMEs, comments, commit messages, pull requests, or specs, for "prose review" or "review the writing", before finishing a change that adds or edits prose, and when asked to improve these writing rules or the linter.
---

# Writing standards

The goal is clear writing without the habits of agent prose. Agent prose differs from human prose in its words, and even more in how its sentences are built. The skill has three parts:

- [words.md](words.md): rules for word choice, with a table of sentences to avoid.
- [rulebook.md](rulebook.md): rules for sentence structure, with the human and agent rates they come from.
- `linter/lint.mjs`: a structure linter for the rules it can check without a full parser.

This skill is in `skills/writing-standards/` of the public repo frolic/repo-defaults. If a file named here isn't next to this SKILL.md, download it from `https://raw.githubusercontent.com/frolic/repo-defaults/main/skills/writing-standards/` to a temporary folder, at the same path, and use that copy.

## Workflow

The workflow has three passes. You follow every rule while you write. Then the linter checks the rules it can see, and a reviewer checks the rest.

### 1. Write

Follow words.md and these structure rules while you draft:

- Put the verb in the first few words, after a short subject (S1, S2).
- Write one main clause per sentence. Don't join two full clauses with ", so", ", and", a semicolon, a colon, or a dash. Write two sentences, or make the reason a "because" clause (S3, P1).
- Put long objects and new information at the end (S4, S6).
- Say what happens in a specific case, often with "if", not the rule for a class of things (S7).
- Write from general to specific, so that the reader can stop at any point and still know the whole change (H1 to H5). Open with a short, plain sentence. Give plain context before the first API name, file, or number. Keep most sentences at the level of behaviour, keep side detail out of parentheses, and keep list items short.
- Leave out details the reader can assume (G1). A fact from your notes or the source is not such a detail: keep what happened, its cause, its effect for the user, and the event that started the change.

### 2. Lint

The linter is the first check. It catches S1, S2 (relative-clause form), S3, S5, S7, H1 to H5, C1, and four word rules from words.md (W1 to W4). It is one file that needs only Node. Save the draft to a file and run:

```sh
node ${CLAUDE_SKILL_DIR}/linter/lint.mjs path/to/draft.md
```

Use `-` instead of a path to read from stdin, `--json` for machine-readable output, and `--keep-template` to also check the PR template sections (Change type, Test plan, Release notes, Code changes, How to revert), which are skipped by default.

Rewrite only the flagged sentences, using the fix for each rule in the rule book. Keep the meaning, the facts, and the code names. Run the linter again, and stop when the score is under the limit. Don't try to clear every flag.

### 3. Review

In the review, check what the linter can't see: the rules in words.md, and S2 for subjects without a relative clause, S4, S6, S8, P1, and G1. Review every draft before you finish, also when the linter passes. Read it again as a new reader, one sentence at a time, and follow the reviewer instructions below. Write down each finding before you fix any. You added each detail on purpose and tend to keep it, so be strict in the deletion test.

To review a whole change, such as a branch before a PR, give the review to a separate agent with read-only instructions. Collect the prose the change adds or edits. Diff it against its base branch, usually `main`, and include uncommitted edits (`git diff main...HEAD` and `git diff`). Keep the prose: Markdown files, comments in code, the commit messages on the branch, and the PR title and body if they exist. Skip generated tables. Label each passage with its `file:line`, or with `commit <sha>` or `PR body`. If no prose is left, say so and stop.

Give the reviewer words.md, rulebook.md, any writing rules the repo's own `AGENTS.md` adds, and the prose. Don't paste the code or the rest of the diff: the reviewer opens the code around a comment only to find its actor, so it reads the prose as a reader of the docs does. Add these instructions verbatim:

> For each sentence that breaks a rule or matches a row of the table in words.md, give the file:line; the sentence; the rule or row it breaks; and a rewrite in plain words. Keep every fact and reason in the rewrite. Report at most twenty sentences, worst first. Do not edit files.
>
> Check the structure of each sentence before its words. A rewrite that keeps the original sentence's shape and only replaces words is not a fix. When the actor matters and the sentence hides it, make the actor the subject. Rewrite clauses in an unnatural order the way a person would say them.
>
> Flag every sentence built around a made-up actor, such as "an app that supports older browsers adds its own", including in commit messages and the PR title and body. Rewrite it to talk to the reader or to name the real thing that acts.
>
> Flag every sentence that doesn't say who acts (S8). One kind gives a thing a person's verb: a document, a class of things, a role, a rule, an abstraction, or a running part that lists, keeps, allows, learns, proves, refuses, or "does that". The other kind is a passive with no one doing the action, as in "Only the data for a view is downloaded". Judge the shape, not the words. Rewrite it to "you" or to the person who acts.
>
> Do the deletion test. In every sentence, find each clause or phrase attached to a noun: a relative clause, a participle, an appositive, or a parenthesis. Delete it and ask what the reader loses. If the reader would assume the detail anyway, cut it, unless it is the point of the sentence or a surprise.

Then read each finding. Dismiss a rewrite that drops a fact or a reason, or reads worse than the original. When a rewrite keeps the original shape and only swaps words, write the sentence again from scratch. Apply the rest, and run the linter again. Then check the findings and the linter output for misses (see the last section).

## Rules for rewriting

- Don't cut sentences into fragments to pass. The linter's rhythm rule (C1) flags short fragments next to long sentences.
- Don't change quoted text, code, API names, or release-note lines that a template requires.
- If a rule conflicts with what the user asked for, follow the user and say which rule you broke.
- A flag is a hint. If a flagged sentence is already the clearest way to say it, keep it.
- Before you finish, compare the final text with your notes or the source. Put back each fact that you dropped in a pass.

## Notice and fix misses

Improve the rules and the linter only from real misses, so watch for them each time you use this skill. A miss is one of these:

- A sentence reads like an agent wrote it, and the linter passes it.
- The linter flags a sentence that is already the clearest way to say it.
- In a review, you find a word pattern that no row of the table in words.md covers.

When you find a miss, tell the user at the end of your reply. Quote the sentence, name the case, and propose the fix. If the user asks you to improve the skill, or you are already working in frolic/repo-defaults, make the fix in its own commit, with the steps in [improving.md](improving.md).
