# Sentence structure rule book

These rules are about how sentences are built, not which words they use. They come from a comparison of 3,582 sentences in the tldraw docs (end of 2025), 6,612 sentences in 2024 PR descriptions, and 11,630 sentences in 2026 PR descriptions, most of which agents wrote. A rule is here only when the two human sets agree and the agent set differs by about 2× or more.

Most rules are rates, not bans. Humans also write long sentences and joined clauses, only less often. Fix the sentences the linter flags until the document score is under the limit. Do not try to remove every flag.

"Linter" means the rule is measured by `linter/lint.mjs`. "Reviewer" means a person or an editor agent checks it.

## S1 Put the verb early

Measured by: linter. Human: the main verb is in the first 3 words in 55% of sentences. Agent: 30%.

The reader learns what happens from the verb. Put a short subject (or no subject, for a command) in front of it, and put the detail after it.

The per-sentence flag counts from the start of the main clause, so a leading "If X," or "To X," does not trigger it (see P1). It flags a main verb after the eighth word: 1.3% of human sentences and 6.8% of agent sentences. The document score counts from the start of the sentence, as the human baseline does.

- Before: A 429 on the typing indicator no longer blocks posting the reply.
- After: The reply now posts even when the typing indicator gets a 429.

## S2 Keep the subject short

Measured by: reviewer, and by the linter for one form. Human: a subject of 4 or more words starts 5% of sentences. Agent: 14%. A relative clause ("that/which/who" + verb) inside the subject: human 0.3 to 0.8%, agent 1.9 to 2.7%.

Move modifiers out of the subject. Name the thing in 1 to 3 words, then say what it does. The linter flags only a subject with a relative clause, because it cannot find the end of other heavy subjects reliably.

- Before: The stable release workflow's dispatch gains a `ref` input.
- After: The stable release workflow now takes a `ref` input when you start it.

## S3 One main clause per sentence

Measured by: linter. Human: 3% of sentences set two full clauses side by side. Agent: 14%.

The pattern is "X; Y", "X: Y", "X — Y", "X, so Y", or "X, and the Y does Z", where each side has its own subject and verb. After ", and", the linter flags only a noun subject, because humans often join a pronoun clause (", and you can ignore it"). Write two sentences. If one clause is the reason or the purpose, make it a subordinate clause instead.

- Before: Lemlist push responses gain `runId`; results are unchanged.
- After: Lemlist push responses now include `runId`. The results stay the same.
- Before: The `Dialog` wrapper had no callers left, so it is removed.
- After: I removed the `Dialog` wrapper because nothing calls it.

## S4 Put the weight after the verb

Measured by: reviewer. Human: 15% of sentences have most of their words before the main verb. Agent: 29%.

Put long objects, places, and purposes at the end of the sentence. End with the new information.

## S5 Keep most sentences under 25 words

Measured by: linter. Human: 7% of sentences have 25 words or more. Agent: 21%.

A long sentence usually holds two ideas. Split it at the second verb.

The per-sentence flag also needs four or more parts: three or more commas, semicolons, colons, dashes, or opening parentheses. Humans write long sentences too, but they rarely string four parts together. On the corpus, the flag hits 1.5% of human sentences and 10.8% of agent sentences. The document score still counts every sentence of 25 words or more.

- Before: Google does not document the spend cap's error, so a refusal the app does not recognise holds runs after 15 minutes, and the provider's message is shown.
- After: Google does not document the spend cap's error. If the app does not recognise a refusal, it holds runs after 15 minutes and shows the provider's message.

## S6 Do not end on a bare verb

Measured by: reviewer. Human: 2.6% of sentences end on the verb. Agent: 6.4%.

"…so it is removed" and "…force-deletes silently" hide who acts and on what. Say what changes and for whom.

## S7 Say what happens, not the rule for a class

Measured by: linter. Human: a subject that starts with "a", "an", "each", "every", or "any" heads 0.6 to 1.8% of sentences. Agent: 7.5%. With a relative clause in that subject: human 0.1%, agent 1.2%.

Agents write sentences like laws: "A method that needs X throws Y", "Each util that uses a view has …". Humans say what happens in a case, often as a condition, or name the specific thing.

- Before: A method that needs a missing plugin throws an error that names the plugin.
- After: If a method needs a plugin that is not installed, it throws an error.

The per-sentence flag needs a finite main verb, so a label such as "A name for debugging" passes. It flags 1.6% of human sentences and 6.5% of agent sentences.

Doc writers also use a generic subject to define a concept ("A zoom can occur when …"). That is fine now and then: this is a rate rule.

## S8 Say who does it: you, or a named person

Measured by: `checkActors` in `src/actors.ts`, with spaCy's parse of each sentence, for a thing as the subject of an action. In the review pass in SKILL.md, the reviewer checks each passive that hides a person.

Agents make a thing the subject of an action, and readers take it for machine prose. The thing can be a document ("Architecture lists"), a class of things ("Apps keep their data"), a role or a rule ("the writer's role allows"), an abstraction ("encryption needs no step"), or a running part ("the host holds data", "storage learns", "the server refuses", "every device keeps it"). Under this rule, no thing is the subject of any action, even a literal one such as holding or storing.

Look at the shape, not the words. Make a person the subject of each action: "you", "we", a company, or a role such as "the owner". When no person acts, write a passive with the thing as its subject ("data is stored on the host"), or "is" ("a page is 4 KiB"). Don't name a thing after "by" in a passive either ("the page is read by a query"): name a person after "by", or no one. When a person does act, name that person, not a passive: write "you download only the data for a view", not "only the data for a view is downloaded".

- Before: The service is a prototype. Architecture lists what isn't built yet.
- After: The service is a prototype, and some parts [aren't built yet](architecture.md#not-built).
- Before: The host holds your app's data.
- After: Your app's data is stored on the host.
- Before: Your device downloads only the data for a view.
- After: When you open a view, you download only its data.
- Before: The server learns little from the size of the data.
- After: Whoever runs the server can tell little from the size of the data.
- Before: Encryption needs no step the user has to understand.
- After: Your users never have to set up or think about encryption.

## S9 Keep to three subordinate clauses

Measured by: `checkActors` in `src/actors.ts`, as `stacked-clauses`, with spaCy's parse of each sentence. In the goals and architecture docs of one repo, we found 4 or more in 6% of sentences.

You lose track of a sentence when you have to hold one clause in mind while you read the next. A relative clause, an adverbial clause, a complement clause, and a clause after "to" each count as one. Each list item and each table cell is read as its own sentence.

Look at the shape, not the words. Give each idea its own sentence, or a list item when the ideas are parallel.

- Before: Not built: a crypto wallet, for which you'd need a small library to check secp256k1, because WebCrypto doesn't have it, and email recovery, which is only safe with a delay that every other owner can stop.
- After: Two parts aren't built. You'd need a small library for a crypto wallet, because WebCrypto has no secp256k1. Email recovery is safe only with a delay, and any other owner can stop it.

## G1 Leave out what the reader can assume

Measured by: reviewer, with the deletion test in SKILL.md. The trailing clause has the same grammar as useful human clauses ("We define a function that calculates the score"). A clause on a noun is at least as common in human text in every form we measured, so the linter cannot flag it. The difference is in meaning: whether the reader already expects the detail.

Agents spell out details that follow from the context, often as a trailing clause on a noun: "throws an error that names the plugin". The reader can assume that an error says what went wrong. Keep the detail only when it is the point of the sentence or the reader would not expect it.

## P1 State purpose and condition as clauses

Measured by: reviewer. Humans write to-clauses ("Run the examples to check the imports") and if-clauses ("If you set the inset to 0, …") about 4× as often as agents.

Agents state a cause and a result ("X, so Y"). Humans state an action and its purpose ("Do X to get Y"), or a condition and its outcome.

## Information hierarchy

Write from general to specific, so that readers can stop at any point. Readers who stop after the first sentence know what the change does. Readers who stop after the first paragraph also know the area and the main idea. Only readers who read to the end need the API names, file paths, and numbers. News writers use the same order (the inverted pyramid).

The linter measures this order with the H rules. "Detail" here means a concrete token: a code span, a number, a file path, an issue reference, or a camelCase name. The linter finds these by their shape, not from a word list.

## H1 Start broad, then go specific

Measured by: linter (first sentence length). Human: the first sentence has a median of 11 to 12 words. Agent: 23 to 24.

In the first sentence, say what the change or the page does, in plain words, with no code identifiers if possible. Take each later sentence one level deeper: the area, then the concept, then the API, then the code. Do not open with "In order to X, this PR Y": it puts the reason in front of the verb.

- Before: In order to keep prompt-injected agent code from escaping the desktop app's local `POST /api/search` endpoint, this PR runs that code in a vm2 `VM` instead of a bare `vm.runInNewContext`.
- After: Agent search code now runs in a sandbox. Before, injected code could escape the desktop app's local search endpoint. The sandbox is a vm2 `VM`.

## H2 Give plain context before the first detail

Measured by: linter. Human documents: a mean of 45 words before the first concrete token. Agent: 22.

Say what changed and why it matters in plain words before you name the first API, file, or number.

## H3 Keep detail sparse

Measured by: linter. Human documents: 2.9 concrete tokens per 100 words. Agent: 8.3. Sentences with 3 or more concrete tokens: human 2.0%, agent 17.5%. A footnote marker ("[2]") and the "(#123)" that GitHub adds to a squashed PR title do not count. A token that has two shapes, such as `Foo.tsx`, counts once.

Agents write every sentence at the most specific level. Keep most sentences at the level of behaviour and ideas. Put API names where the reader needs them, and leave the full list to the code changes section or the code.

- Before: sync-core: `TLSyncRoom` and `TLSocketRoom` take `rules`; `handleSocketConnect` takes `user`.
- After: Sync rooms can now check each change against rules for the user who made it.

## H4 Keep side detail out of parentheses

Measured by: linter. Human documents: 1.1 parentheses per 10 sentences. Agent: 3.0. Per sentence, a parenthesis that holds a concrete token or a list: human 1.5%, agent 13.8%.

The per-sentence flag ignores call syntax ("`getX()`"), a whole sentence in parentheses, a bare issue reference ("(#123)"), and a short gloss in plain words ("(or facepile)"). Humans use these often. The document score counts every parenthesis.

A parenthesis puts a second, more specific level inside a sentence, so the reader must read both levels at once. If the detail matters, give it its own sentence after the general one. If it does not, leave it out (G1).

## H5 Keep list items short

Measured by: linter. Human documents: the median list item has 6 words. Agent: 19.

Humans use lists for short, parallel items. Agents use them as a column of full paragraphs. If an item needs a full sentence or more, write a paragraph instead.

## C1 Keep the rhythm even

Measured by: linter. Human: adjacent sentences differ in length by a median of 4 to 6 words. Agent: 8.

Agents put 3-word fragments ("No backfill.") next to 30-word sentences. Write full, medium-length sentences. Do not fix the other rules by cutting everything into short fragments: that fails this rule.

## How the linter scores a document

Per sentence, the linter flags S1, S2 (relative clause form), S3, S5, S7, H3, and H4. It also flags four word rules from words.md, with the checks in `src/prose.ts`: W1 a made-up actor, W2 a list without a serial comma, W3 a ruled-out word or an em dash, and W4 a package name in a code span. For each document it measures S1, S3, S5, H1 to H5 and C1. It turns each into a distance from the human average, in standard deviations, and takes the mean. The limit is the score of the 90th-percentile human document. Documents with fewer than 4 sentences are not scored.

On the calibration set, 4% of human docs, 15% of 2024 PRs and 87% of 2026 agent-marked PRs score above the limit. Before the H2 to H5 measures, the agent rate was 68%. These numbers come from the same documents that the baseline was measured on, so expect a higher false-positive rate on new text. Treat the score as advice, not as a CI gate.

The linter uses part-of-speech tags from `compromise`, not a full parser. It finds the main verb in about 83% of sentences the same way a dependency parser (spaCy) does. Per-sentence flags are hints. The document score is more reliable than any single flag.
