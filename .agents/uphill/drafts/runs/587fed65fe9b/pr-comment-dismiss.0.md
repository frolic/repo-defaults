Clicking empty canvas while you write a new comment now cancels the comment. Before, it moved the composer to the click.

### Before

The comment tool stays active while a composer is open. When you clicked outside the composer, `PendingComposer` cleared `pendingComment`. Then the same click reached `CommentIdle.onPointerDown`, and that placed a new composer at the click point. So you stayed in the comment tool and the composer just moved.

### After

Now a press on the canvas ends the placement. `CommentIdle.onPointerDown` switches to the select tool, and the tool's `onExit` drops the composer. The draft text stays in the draft store. The dismiss listener skips presses inside `.tl-canvas` to let the tool see that a composer was open. Clicks on the UI or on comment pins still close the composer. Pins render through `EditorPortal`, outside `.tl-canvas`.

### Implementation notes

The dismissing click is consumed. It doesn't select a shape under the pointer, and it doesn't clear the selection. Right-click, middle-button, and spacebar pans on the canvas no longer close the composer. Those presses never reach `onPointerDown` in the tool.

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
