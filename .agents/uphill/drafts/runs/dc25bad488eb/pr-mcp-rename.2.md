Renaming a frame through the `rename` op of the MCP server's `apply_ops` now changes the frame's name. Before, the op reported success and left the name alone.

The `update_shape` canvas action wrote text only to `props.richText` and skipped any shape without it. Frames keep their label in `props.name`, so the rename changed nothing except `meta.agentEdit`, which it stamped before reporting success. `get_cluster_info` kept showing the old name because the name had never changed.

`update_shape` now writes `props.name` for a frame. A shape with neither property, such as a line or an image, now throws "This shape cannot contain a text label", the same error `duplicate` gives. A `rename` or a `place` with `text` on such a shape returns an op error instead of claiming success.

I added two tests in `ops.test.ts`. One renames a frame and checks `props.name`. The other renames a line and checks that the op returns the error and leaves the line unchanged. After the fix, a renamed frame shows its new name on the canvas and in `get_cluster_info`.
