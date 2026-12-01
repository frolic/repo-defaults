Yes, it's real. The `rename` op in the MCP server's `apply_ops` reported success on frames but never changed the name.

The `update_shape` canvas action renames a shape by writing text to `props.richText`. It skipped any shape without `richText` and raised no error. Frames keep their label in `props.name`, which that code never checked.

I opened https://github.com/tldraw/tldraw/pull/11689 with a fix and a unit test. For frames, `update_shape` now writes `props.name`. For any other shape with no label, it throws "This shape cannot contain a text label", the same error `duplicate` already gives.
