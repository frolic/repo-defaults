Renaming a frame through the MCP server did nothing, yet the op reported success. I ran the `rename` op in `apply_ops` on a frame and got a success back. I then asked `get_cluster_info` for the name four times, and the old name came back each time.

`get_cluster_info` was right. The bug was in the `update_shape` canvas action, which wrote text to `props.richText` and skipped any shape without that prop. Frames store their label in `props.name`, so the action found nothing to write. The only change from the rename was a `meta.agentEdit` stamp.

Now `update_shape` writes `props.name` when the shape is a frame. A shape with no label throws "This shape cannot contain a text label", the same error `duplicate` already gives. A `rename` on a line, an image or a similar shape therefore returns an op error. The same goes for a `place` with `text` on those shapes.

I added two tests to `ops.test.ts`. One renames a frame and checks the new name. The other renames a line and checks that it gets the error and stays as it was. After the fix, a renamed frame shows its new name on the canvas and in `get_cluster_info`.
