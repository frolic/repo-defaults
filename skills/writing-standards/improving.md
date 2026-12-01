# Improving writing-standards

Use these steps when the rules or the linter miss a case. Make the change in a clone of frolic/repo-defaults, so every repo and session gets it.

## Adding examples and rules

When a review finds a pattern about words that no row of the table in words.md covers, add a row with the original sentence and the rewrite. An example shows a pattern more clearly than a rule does.

For sentence structure, `linter/examples.json` holds real sentences with the result a reviewer expects. `linter/corpus/` holds 800 human sentences (2025 docs and 2024 PRs) and 800 sentences from agent-marked 2026 PRs. `pnpm test` runs both against `linter/lint.ts`.

When a sentence reads like an agent wrote it and the linter passes it:

1. Add the sentence to `examples.json` as written, with `expect`, `source`, and a `note`. Add a reviewer rewrite as a `pass` example if you have one.
2. If the linter can't catch it yet, add `todo` with the reason. The tests then leave the example out.
3. Find the structure behind it. If a structure separates the corpus files (steps 4 and 5), add a linter check. If no structure does, as with G1, add a reviewer rule to the rule book and a step to the review pass. Either way, add guidance to the write pass.
4. To fix the linter, describe the structure, not the words. Name the clause roles, positions, and word classes ("a relative clause inside the subject", "an indefinite determiner heads the subject"). Don't match content words such as "names" or "error": a word list only catches the sentences you already have.
5. Measure the new check on both corpus files. Keep it only if it flags agent sentences at least twice as often as human sentences. `test/writingStandards.test.ts` enforces this for every per-sentence rule.
6. Add the rule to `rulebook.md` with its human and agent rates and a before and after example, then remove the `todo`.
7. Run `pnpm build:lint` to rebuild `lint.mjs`, the bundle of `lint.ts` and its dependencies. The test fails when `lint.mjs` is stale.

When the linter flags a sentence that is already the clearest way to say it, add the sentence to `examples.json` with `expect` set to `pass` and a `note` on why it reads well. Then change the check as steps 4 to 7 say, and make sure that both corpus tests still pass.

Keep the corpus files as a fixed sample. If you replace them, measure every rule again.

## Measuring with uphill

`pnpm exec uphill linter` scores the linter on four metrics and lists the changes worth the most points. The script is `.agents/uphill/metrics/linter.ts`, and the targets are in `.agents/uphill/uphill.baseline.yaml`.

- `rule-separation`: the agent flag rate over the human flag rate for each per-sentence rule. The target is 4. The test gate is 2.
- `human-flag-rate`: the percent of human sentences a rule flags. The target is 2.
- `doc-verdict`: the document result for each block of 40 corpus sentences. Agent blocks must fail and human blocks must pass.
- `examples`: agreement with each example in `examples.json`. Todo examples count as misses.

Run it before and after a change. Keep a change only if no metric gets worse.

## Retraining the model

`linter/train.ts` trains M1 and the document score from `linter/train/human.json` and `linter/train/agent.json`. Each holds documents as lists of sentences:

- Human: tldraw/tldraw PRs opened in 2024 without an agent marker, and the tldraw docs, example READMEs, and example code comments at commit `366895a`.
- Agent: tldraw-internal and tldraw/tldraw PRs from 2026 that an agent marked.

The training set leaves out every sentence of the corpus files, and every PR that shares a sentence with them, so the corpus measures the model on text it has not seen. Some docs pages share a page with corpus sentences, so the human docs results are a little optimistic.

To retrain, add documents to the training files, run `node skills/writing-standards/linter/train.ts`, then `pnpm build:lint`. Keep a new model only if the uphill metrics don't get worse. Don't add text that an agent may have written, such as `CONTEXT.md` or `CLAUDE.md` files, to the human file.

## Changing the limits

`linter/rules.json` holds the per-sentence limits and the human mean of each document measure. `train.ts` sets the M1 and document limits in `linter/model.json` from cross-validation. The values come from the tldraw docs at commit `366895a` (31 December 2025) and from tldraw/tldraw PRs opened in 2024. To change a limit, measure it again on human text. Don't tune it against the draft you are checking. Rebuild `lint.mjs` after a change, because the bundle includes the limits.
