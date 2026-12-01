Renaming a frame through the MCP server's `apply_ops` now changes the frame's name. Before, the op reported success and did nothing.

Frames keep their label in `props.name`, but the `update_shape` canvas action only wrote text to `props.richText` and skipped any shape without it. The only effect of a rename was a `meta.agentEdit` stamp, so the op still looked successful. `get_cluster_info` was correct throughout: it kept returning the old name because the name had never changed, even after four retries.

`update_shape` now writes `props.name` for a frame. For any other shape with no text label, it throws "This shape cannot contain a text label", the same error `duplicate` already gives. A `rename`, or a `place` with `text`, on a line, an image, or a similar shape now returns an op error instead of claiming success.

I added two tests in `ops.test.ts`. One renames a frame and checks the new name. The other renames a line, expects the error, and checks that the line is unchanged. After the fix, a renamed frame shows its new name on the canvas and in `get_cluster_info`.
