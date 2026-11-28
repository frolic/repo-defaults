# Refactor

You own the contract. The structure changes and the behavior doesn't. If the cleanup finds a bug or a missing feature, split it out, and ship the structural change first.

1. Pin the behavior before you move anything: a test at the interface, a snapshot, or a script that compares the old and new output. A type check and a lint pass are not a pin.
2. Name the structure the code is missing (`principle-model-the-domain`): a state machine instead of flags, a table instead of branches, or a type instead of a repeated assumption about a shape. If the code is already clear where it is, leave it.
3. Name the target shape, as if you built the part today (`principle-foundational-thinking`). If it crosses a function boundary, run `architect` first.
4. Delete first (`principle-subtract-before-you-add`): dead code, one-caller wrappers, validators that repeat a check the types already make, and references to removed names.
5. Move in small steps that keep the pin passing. When an API changes shape, move every caller and delete the old API in the same change (`principle-migrate-callers-then-delete-legacy-apis`). Keep no compatibility shim and no second path. Search for each renamed name in strings, docs, and comments too.
6. Prove the behavior didn't change on the real thing (`principle-prove-it-works`). For a large reshape, run the comparison script against the old and new code.
7. Keep the change only if it lowers what a reader has to hold in their head (`principle-minimize-reader-load`): fewer layers between a question and its answer, less mutable state, or fewer names. If it doesn't, revert it.
8. Finish as the skill's "Finish" section says.

Reply with the structure that changed, the pin you held it to, the proof, what a reader no longer has to track, and anything you reverted.
