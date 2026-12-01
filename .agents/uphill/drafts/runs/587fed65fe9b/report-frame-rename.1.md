Yes, the bug is real. Renaming a frame with `apply_ops` reported success, but the frame kept its old name.

The cause was in `update_shape`. It wrote the new text to `props.richText` and skipped any shape without that prop. Frames store their label in `props.name`. The rename never reached it.

Now `update_shape` writes `props.name` for frames. Shapes with no label throw "This shape cannot contain a text label", the same error `duplicate` already gives.

The fix and a unit test are in https://github.com/tldraw/tldraw/pull/11689.
