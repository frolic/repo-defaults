Clicking empty canvas while you write a new comment now closes the composer. Before, it moved the composer to the click.

### Before

The comment tool stays active while a composer is open. `PendingComposer` listens for `pointerdown` in the capture phase and cleared `pendingComment` on any outside press. The same press then reached `CommentIdle.onPointerDown`, which started a new placement at the click point. Clicking away re-placed the composer, and you stayed in the comment tool.

### After

A press on the canvas while a composer is open now ends the placement. `CommentIdle.onPointerDown` switches to the select tool, and the tool's `onExit` drops the composer. The draft text stays in the draft store. The dismiss listener skips presses inside the editor's `.tl-canvas`, so the tool can see that the composer was open. Clicks on the UI or on comment pins still close the composer, as before. Pins render through `EditorPortal`, outside `.tl-canvas`.

### Implementation notes

The dismissing click is consumed. It doesn't select a shape under the pointer, and it doesn't clear the selection. Right-click and middle-button or spacebar pans on the canvas no longer close the composer, because those presses don't reach the tool's `onPointerDown`.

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
