# Feature

You own the design. Settle the shape before anyone writes logic, and verify the result yourself.

1. Trace the part of the system the feature touches, with `how` if you don't know it. Read the docs and the decision log for it.
2. Ask whether each part of the feature has to be built now. If a part is purely additive and nothing in the next release depends on it, recommend deferring it, with what would make it worth building. Drop a part the owner asked for only when they agree, and keep building it until they answer. Build now only what would be a breaking change to add later: a hook, an interface slot, or a stored-format slot.
3. Redesign as if the requirement had been there from day one (`principle-redesign-from-first-principles`). Write down what you would assume in the obvious design, and list at least one option that changes it. Compare the options by what each removes and what each costs.
4. Name the data shape first (`principle-foundational-thinking`, `principle-model-the-domain`): the types; a state machine or a table, when one fits; and what concurrent actors share. If the change crosses a function boundary, run `architect` for the types and signatures before any logic.
5. Settle an open choice by running it. If two shapes both look right and running both would show which is better, prototype both (`principle-exhaust-the-design-space`). If the design is contested, run `interrogate` on it before the build. If it adds a public name, key layout, or route, take the options to the owner first (see the "Agent work" section of workflow.md).
6. Subtract before you add (`principle-subtract-before-you-add`): delete the dead code, the unused option, and the old path that the feature replaces, in its own commit first.
7. Build the smallest change that reaches the design (`principle-laziness-protocol`). Split the work by the files each part writes: you can build independent parts in parallel, but build parts that write the same file one after another. Give a subagent that builds a part the brief described in the skill's "Delegate" section.
8. Write the tests at the interface, as a caller sees it (`principle-test-behavior-not-implementation`), and count the requests and bytes a flow costs when the change can change them.
9. Follow the skill's "Finish" section.

Reply with what you built, the shape you chose and the option you didn't, and any choice left for the owner.
