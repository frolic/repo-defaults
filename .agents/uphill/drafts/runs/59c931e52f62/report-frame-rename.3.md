Yes, it's real. The `rename` op in the MCP server's `apply_ops` reported success on frames but didn't change their name.

The cause was in the `update_shape` canvas action. It only wrote text to `props.richText` and skipped any shape without that prop. Frames keep their label in `props.name`, which that action never touched.

I fixed it in https://github.com/tldraw/tldraw/pull/11689, with a unit test. `update_shape` now writes `props.name` for frames. If a shape has no label at all, it throws "This shape cannot contain a text label", the same error `duplicate` already gives.
