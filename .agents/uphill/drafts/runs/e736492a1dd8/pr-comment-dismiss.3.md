This PR makes a click on empty canvas dismiss a new comment's composer instead of moving it.

### Before

The comment tool stays active while a composer is open. A press outside the composer cleared `pendingComment` through a `pointerdown` listener in `PendingComposer`. The same press then reached `CommentIdle.onPointerDown`. That started a new placement at the click point, so the composer moved and you stayed in the comment tool.

### After

A press on the canvas now ends the placement if a composer is open. `CommentIdle.onPointerDown` switches to the select tool. The tool's `onExit` then drops the composer, and the draft text stays in the draft store.

The dismiss listener skips presses inside the editor's `.tl-canvas`, so the tool can see that a composer was open. Clicks on the UI still close the composer. Clicks on comment pins also close it, because pins render through `EditorPortal` outside `.tl-canvas`.

### Implementation notes

The dismissing click is consumed. It doesn't select a shape under the pointer or clear the selection. Right-clicks and middle-button or spacebar pans on the canvas no longer close the composer. Those presses never reach `onPointerDown`.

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
