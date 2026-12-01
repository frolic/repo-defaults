This PR makes a click on empty canvas dismiss a new comment's composer. Before, the click moved the composer to the click point.

### Before

The comment tool stays active while a composer is open. Pressing outside the composer cleared `pendingComment` in the capture-phase `pointerdown` listener of `PendingComposer`. The same press then reached `CommentIdle.onPointerDown`. That started a new placement at the click point. You stayed in the comment tool and the composer moved.

### After

Pressing the canvas while a composer is open now switches to the select tool. `CommentIdle.onPointerDown` does the switch, and the tool's `onExit` drops the composer. The draft text stays in the draft store. The dismiss listener skips presses inside the editor's `.tl-canvas` so the tool can see the composer was open. Clicks on the UI or on comment pins still close the composer as before. Pins render through `EditorPortal`, outside `.tl-canvas`.

### Implementation notes

The dismissing click is consumed. It doesn't select a shape under the pointer or clear the selection. Right-click and middle-button or spacebar pans on the canvas no longer close the composer. Those presses don't reach the tool's `onPointerDown`.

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
