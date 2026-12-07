# Prototype

The output is a decision, not code. Write a prototype as throwaway code, to settle one design choice cheaply. For the real build, follow the feature playbook.

1. Write the decision you build the prototype to make: which shape, which interaction, or which behavior under a load or a delay. With no decision to make, don't build a prototype.
2. Build each option in a scratch folder or a draft branch, as fast as you can. Skip tests, abstractions, and polish. Try an option nobody asked for when it might be better.
3. Measure what the decision depends on: the requests, round trips, and bytes; the time; what survives a reload; or how it looks, in screenshots. Vet each number before you trust it (`principle-explain-the-number`, `benchmark-checklist`).
4. Compare the options side by side, with the data, and recommend one. If the choice needs the owner's taste, show them that data in the question.
5. Write what you found in a doc or in the decision log, since the code won't be kept.

Reply with the options you tried, the data, your recommendation, and where the throwaway code is.
