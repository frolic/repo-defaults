Renaming a frame through the MCP server's `apply_ops` now changes the frame's name. Before, the op reported success and the name stayed the same.

`update_shape` only wrote text to `props.richText` and skipped any shape without it. Frames keep their label in `props.name`, so the rename did nothing except stamp `meta.agentEdit`. `get_cluster_info` was correct to keep returning the old name.

Now `update_shape` writes `props.name` for frames. If any other shape has no label, it throws "This shape cannot contain a text label", the same error `duplicate` already gives. A `rename` or a `place` with `text` on a line, an image or a similar shape now returns an op error instead of claiming success.

I added two tests in `ops.test.ts`. One renames a frame and checks `props.name`. The other renames a line and checks that the op returns the error and the shape is unchanged.

After the fix, a renamed frame shows its new name on the canvas and in `get_cluster_info`.
