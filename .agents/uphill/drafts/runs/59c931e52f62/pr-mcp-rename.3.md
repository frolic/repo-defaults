Renaming a frame through the MCP server now changes its name. Before, `apply_ops` reported success and nothing changed.

The `rename` op on a frame returned success, but `get_cluster_info` kept showing the old name, even after four tries. The only effect was a `meta.agentEdit` stamp on the frame. `get_cluster_info` was correct all along, because the name had never changed.

The `update_shape` canvas action wrote text only to `props.richText` and skipped any shape without it. Frames store their label in `props.name`, not `props.richText`. The rename therefore did nothing, and the op still reported success.

Now `update_shape` writes `props.name` when the shape is a frame. If the shape is any other type without a label, such as a line or an image, it throws "This shape cannot contain a text label". `duplicate` already gives the same error. Renaming those shapes, or placing text on them, now returns an op error instead of claiming success.

After the fix, a renamed frame shows its new name on the canvas and in `get_cluster_info`.

Two tests in `ops.test.ts` cover this. One renames a frame and checks `props.name`. The other renames a line, expects the error, and checks that the line is unchanged.
