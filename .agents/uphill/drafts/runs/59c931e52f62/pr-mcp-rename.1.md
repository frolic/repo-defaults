Renaming a frame with the MCP server's `apply_ops` now works. Before, the op reported success and changed nothing.

I hit this when a `rename` op on a frame succeeded, but `get_cluster_info` still showed the old name after four tries. `get_cluster_info` was correct. The op had only stamped `meta.agentEdit`.

The cause is in the `update_shape` canvas action. It wrote text only to `props.richText` and skipped any shape without that prop. Frames keep their label in `props.name`, so the rename did nothing. The stamp made it look like it worked.

`update_shape` now writes `props.name` for frames. For any other shape with no label, it throws "This shape cannot contain a text label", the same error `duplicate` already gives. A `rename` or a `place` with `text` on a line or an image now returns an op error instead of claiming success.

After the fix, a renamed frame shows its new name on the canvas and in `get_cluster_info`. I added two tests in `ops.test.ts`. One renames a frame, and the other checks that a line reports the error and stays unchanged.
