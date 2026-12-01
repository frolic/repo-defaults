This PR makes a click on empty canvas close a new comment's composer instead of moving it.

### Before

The comment tool stays active while you write a new comment. Pressing outside the composer cleared `pendingComment` in a `pointerdown` listener in `PendingComposer`. Then the same press reached `CommentIdle.onPointerDown`, and that started a new placement at the click point. So the composer jumped to the click, and you stayed in the comment tool.

### After

Pressing on the canvas while a composer is open now ends the placement. `CommentIdle.onPointerDown` switches to the select tool. The tool's `onExit` then drops the composer. The draft text stays in the draft store. The dismiss listener now ignores presses inside the editor's `.tl-canvas`, because otherwise the tool couldn't see that the composer was open. Clicks on the UI still close the composer, as they did before. So do clicks on comment pins, which render through `EditorPortal` outside `.tl-canvas`.

### Implementation notes

The dismissing click is consumed. It doesn't select a shape under the pointer or clear the selection. Right-click, middle-button pans, and spacebar pans on the canvas no longer close the composer. Those presses never reach the tool's `onPointerDown`.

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
