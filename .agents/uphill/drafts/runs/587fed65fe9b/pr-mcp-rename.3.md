Renaming a frame through the MCP server did nothing. The `rename` op said it worked, but the frame kept its old name. I tried four times, and `get_cluster_info` showed the old name every time. It was telling the truth. The op had only stamped `meta.agentEdit` and then reported success.

The `update_shape` action wrote text to `props.richText` and skipped any shape that lacked it. Frames keep their label in `props.name`, so a rename had no effect on them.

This PR makes `update_shape` write `props.name` for frames. If you rename a line or an image, or place text on one, you now get an op error instead of a false success. The error is "This shape cannot contain a text label", the same one `duplicate` already gives.

After the fix, a renamed frame shows the new name on the canvas and in `get_cluster_info`. Two new tests cover a frame rename and a line rename.
