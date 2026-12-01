Clicking the canvas while you write a comment now closes the composer instead of moving it.

### Before

The comment tool stays active while a new comment's composer is open. A click outside the composer cleared `pendingComment` through a capture-phase `pointerdown` listener in `PendingComposer`. Then the same click reached `CommentIdle.onPointerDown` and started a new placement at that point. The composer moved to the click, and you stayed in the comment tool.

### After

Pressing the canvas while a composer is open now ends the placement. `CommentIdle.onPointerDown` switches to the select tool, and the tool's `onExit` drops the composer. Your draft text is still kept in the draft store. The dismiss listener now ignores presses inside the editor's `.tl-canvas`. That lets the tool see that the composer was open. Clicks on the UI or on comment pins still close the composer as before. Pins render through `EditorPortal`, outside `.tl-canvas`.

### Implementation notes

The dismissing click is consumed, so it doesn't select a shape under the pointer or clear the selection. Right-click and middle-button or spacebar pans on the canvas no longer close the composer. Those presses don't reach the tool's `onPointerDown`.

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
