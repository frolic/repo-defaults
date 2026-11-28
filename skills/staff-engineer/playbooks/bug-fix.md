# Bug fix

You own the cause, not the symptom. Every line you ship traces to evidence from a run. A guard that "might help" is a hypothesis, and it doesn't ship.

1. Reproduce the bug yourself, on the surface where it was seen, or on a local stack that can show it. If it won't reproduce, narrow the conditions or add logging until it does. Ask the person who reported it only for what you can't reach, and say what that is.
2. Find the cause by elimination (`principle-fix-root-causes`). List the hypotheses, then run the check that rules out the most of them, and repeat until one survives. Read the history of the code with `why` for a regression. Confirm the cause with a run, not with a reading of the code.
3. If two fixes have failed on the same assumption, stop and test the assumption (`principle-attack-the-premise`). Write it in one sentence and check whether it holds before a third fix.
4. Fix the first place the system went wrong. A guard is a fix only when the state it handles is legitimate. If the fix crosses a function boundary, run `architect` for its shape. If the fix needs a third special case in the same part, the design above it is wrong: redesign that part instead.
5. Commit the failing test first and the fix on top (`tdd`), when the bug has a cheap test at the interface. Name the invariant the bug broke in the test and in the commit message.
6. Revert anything an earlier hypothesis added that the evidence didn't support.
7. Finish as the skill's "Finish" section says, and run the original reproduction again on the same surface.

Reply with what was broken, the cause, the fix, and the failing and then passing output of the reproduction.
