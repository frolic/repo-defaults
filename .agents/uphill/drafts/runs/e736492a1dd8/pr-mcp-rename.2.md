Renaming a frame through the MCP server now works.

Before, the `rename` op in `apply_ops` said it succeeded, but the frame kept its old name. We tried four times and `get_cluster_info` still returned the old name, because that was the true data. The rename only stamped `meta.agentEdit` on the frame.

The `update_shape` canvas action wrote text to `props.richText` and skipped any shape without it, with no error. Frames store their label in `props.name`. Because of that, the rename had nothing to change.

Now `update_shape` writes `props.name` for a frame. For any other shape with no label, it throws "This shape cannot contain a text label", the same error `duplicate` already gives. A rename of a line or an image, or a `place` with `text` on one, now returns an op error and not a false success.

A renamed frame now shows its new name on the canvas and in `get_cluster_info`. Two new tests in `ops.test.ts` rename a frame and a line.
