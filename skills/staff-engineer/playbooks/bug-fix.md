# Bug fix

Fix the cause, not the symptom. Each line of the fix rests on evidence from a run, so don't add a guard that only might help.

1. Reproduce the bug yourself, on the surface where it was seen, or on a local stack that can show it. If it won't reproduce, narrow the conditions or add logging until it does. Ask the person who reported it only for what you can't reach, and say what that is.
2. Find the cause by elimination (`principle-fix-root-causes`). List the hypotheses, then run the check that rules out the most of them, and repeat until one hypothesis is left. For a regression, read the code's history with `why`. Confirm the cause with a run, not with a reading of the code.
3. Before the first fix, write in one sentence what a fix would take as given, such as a format, an interface, or the data model, and list any option that changes it (`principle-attack-the-premise`). An option that removes the condition can make the narrow fix unnecessary. If two fixes still fail, test that sentence before a third.
4. Fix the first place the system went wrong. A guard is a fix only when the state it handles is legitimate. If the fix crosses a function boundary, run `architect` for its shape. If the fix needs a third special case in the same part, the design above it is wrong: redesign that part instead.
5. Commit the failing test first and the fix on top (`tdd`), when the bug has a cheap test at the interface. In the test and in the commit message, name the invariant the bug broke.
6. Revert each change you made for a hypothesis that the evidence didn't support.
7. Finish as the skill's "Finish" section says, and run the original reproduction again on the same surface.

Reply with what was broken, the cause, the fix, and the failing and then passing output of the reproduction.
