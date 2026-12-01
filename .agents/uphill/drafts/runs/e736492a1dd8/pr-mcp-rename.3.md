Renaming a frame through the MCP server now works. Before, it said it had worked when it hadn't.

I ran the `apply_ops` rename op on a frame and got a success reply. The name stayed the same in `get_cluster_info`, even after four tries. The only change was a `meta.agentEdit` stamp. `get_cluster_info` was fine, since the frame really hadn't changed.

The cause was the `update_shape` canvas action. It only wrote text to `props.richText` and quietly skipped any shape without that prop. Frames keep their label in `props.name`. The new name was thrown away, and the stamp was added anyway.

Now `update_shape` writes `props.name` for frames. Any other shape without a label throws "This shape cannot contain a text label", the same error `duplicate` already gives. If you rename a line or an image, or place text on one, you now get an op error and not a false success.

After the fix, a renamed frame shows the new name on the canvas and in `get_cluster_info`. I added two tests in `ops.test.ts`, one that renames a frame and one that renames a line.
