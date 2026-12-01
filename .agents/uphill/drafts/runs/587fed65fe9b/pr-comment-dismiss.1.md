Clicking empty canvas while you write a new comment now closes the composer instead of moving it.

### Before

The comment tool stays active while a composer is open. When you pressed outside the composer, `PendingComposer` cleared the pending comment. Then the same press reached `CommentIdle.onPointerDown` and placed a new composer at the click. You never left the comment tool.

### After

When you press the canvas with a composer open, `CommentIdle.onPointerDown` switches to the select tool, and the tool's `onExit` drops the composer. Your draft text stays in the draft store. The dismiss listener now skips presses inside `.tl-canvas`, which lets the tool see that a composer was open. Clicks on the UI still close the composer. Clicks on comment pins also close it, because pins render through `EditorPortal` outside `.tl-canvas`.

### Implementation notes

The dismissing click is consumed. It doesn't select a shape under the pointer or clear the selection. On the canvas, right-clicks and middle-button or spacebar pans no longer close the composer, because those presses never reach `onPointerDown`.

### Change type

- [x] `bugfix`

### Test plan

1. Pick the comment tool and click the canvas to open a composer.
2. Click empty canvas elsewhere: the composer closes and the select tool is active.
3. Pick the comment tool again: the draft text is restored.

- [x] Unit tests: the updated test in `comment-tool.test.ts` fails on `main` (the second click re-places the composer)

### Release notes

- Clicking the canvas while writing a new comment now cancels it and returns to the select tool, instead of moving the comment.

### Code changes

| Section   | LOC change |
| --------- | ---------- |
| Core code | +11 / -2   |
| Tests     | +3 / -6    |
