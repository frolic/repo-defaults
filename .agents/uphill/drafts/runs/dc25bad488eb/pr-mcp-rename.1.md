Renaming a frame through the MCP server's `apply_ops` now changes the frame's name. Before, the op reported success and did nothing.

The `update_shape` canvas action wrote text only to `props.richText` and skipped any shape without it. Frames keep their label in `props.name`, which meant a rename on a frame did nothing except stamp `meta.agentEdit`. I retried four times and `get_cluster_info` kept returning the old name. It was right to, because the name had never changed.

`update_shape` now writes `props.name` when the shape is a frame. If the shape is any other type without `richText`, such as a line or an image, it throws "This shape cannot contain a text label", the same error `duplicate` already gives. A `rename`, or a `place` with `text`, on those shapes now returns an op error instead of claiming success.

I added two tests in `ops.test.ts`. One renames a frame and checks `props.name`. The other renames a line and checks that the op returns an error and leaves the shape unchanged.
