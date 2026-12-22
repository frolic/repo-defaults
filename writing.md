# Writing

Write clearly, and leave out the habits of agent prose. The `writing-standards` skill holds the full rules and the workflow: [word choice](skills/writing-standards/words.md) with a table of sentences to avoid, [sentence structure](skills/writing-standards/rulebook.md), and a structure linter. Use it whenever you write or edit docs, READMEs, code comments, JSDoc, commit messages, or PR titles and bodies. The rules below are the short form, for every repo that includes repo-defaults.

- Use plain, specific words that keep the detail and the reason. Lead with the effect.
- Use literal verbs and the name that already exists. Don't use figurative verbs such as "lands" or "absorbs", slogans, or AI vocabulary.
- Put the verb in the first few words, after a short subject. Write one main clause per sentence, and make a reason or a condition a subordinate clause.
- Write from general to specific. Open with a short, plain sentence, and give plain context before the first API name, file, or number.
- Don't invent an actor ("an app that supports older browsers adds its own"). Talk to the reader or name the real thing that acts. The prose checks (`check` in `src/prose.ts`) and `check-commit-message` reject these phrases.
- Say who does it: make a person the subject of each action, such as "you", "we", a company, or a role such as "the owner". Never make a thing the subject of an action ("the host holds data", "storage keeps it", "Architecture lists"). Write "data is stored on the host", or "you download only the data for a view". Don't name a thing after "by" in a passive either ("the page is read by a query"): name a person after "by", or no one. A thing can still be the subject of "is" ("a page is 4 KiB"). You find these sentences in docs, in comments, and in the strings in code with `checkActors` in `src/actors.ts`.
- Put a comma before the `and` or `or` that ends a list of three or more items. The prose checks and `check-commit-message` look for these lists.
- Write package names as plain text, never in a code span. The prose checks reject a scoped name in a code span.
- No em dashes. The prose checks reject them, with the AI vocabulary and the figurative verbs.
- Keep docs, comments, commit messages, and PR bodies blameless and self-contained: don't name people, private projects, or other repos. In a commit message, say why you made the change and what else you considered.

## Docs

- The code and `docs/` are the source of truth. Move a decision made in a chat or a pull request into `docs/`.
- In `docs/` and the READMEs, describe the present. Put reasons and history in commit messages.
- If a change makes a doc or a README wrong, fix it in the same commit.
- `docs/proposals/` holds a plan that isn't built yet. As you build each step, move its part out of the plan and into the other docs.

## Pull requests

Write a pull request that asks for review so a person who hasn't seen the code or the thread can approve it from the text alone.

- In the title, say what changes in plain words ("Adding a member reads only the new member's record"), not which function changed.
- Give the body short sections: what changes, the trade-off, the other option, and the tests. End it with one direct question.
- Open "What changes" with the effect on a person or an app, with a concrete number where one exists ("1 read, not 4").
- Name a function or a file only where the reviewer needs it to check the change. Describe the behavior, not the code path.
- Leave out internal ids (plan items, review rounds), test file names, timing logs, and how the change was built. Put these in the commit message, or nowhere.

## Review

Before you finish a change that adds or edits prose, run the review pass of the `writing-standards` skill. A second agent reads only the prose the change adds or edits, checks it against the rules, and suggests rewrites. When you also run `interrogate`, run this pass as well, because the `interrogate` agents review the code and not the prose.
