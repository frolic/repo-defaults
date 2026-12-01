This PR makes a click on empty canvas dismiss a new comment's composer. Before, the click moved the composer to the click point.

### Before

The comment tool stays active while a new comment's composer is open. When you pressed outside the composer, `PendingComposer`'s capture-phase `pointerdown` listener cleared `pendingComment`. The same press then reached `CommentIdle.onPointerDown`, which started a new placement at the click point. The composer moved to where you clicked, and you stayed in the comment tool.

### After

If you press the canvas while a composer is open, `CommentIdle.onPointerDown` switches to the select tool. The tool's `onExit` then drops the composer. The draft text stays in the draft store. The dismiss listener now skips presses inside the editor's `.tl-canvas`. That lets the tool see that the composer was open. Clicks on the UI or on comment pins still close the composer as before, because pins render through `EditorPortal`, outside `.tl-canvas`.

### Implementation notes

The dismissing click is consumed. It doesn't select a shape under the pointer or clear the selection. Right-click, middle-button pans, and spacebar pans on the canvas no longer close the composer, because those presses don't reach the tool's `onPointerDown`.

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
