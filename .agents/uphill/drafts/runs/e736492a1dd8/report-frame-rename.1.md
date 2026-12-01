Yes, it's real. Renaming a frame through the MCP server reported success, but the frame kept its old name.

The `update_shape` canvas action was the cause. It wrote text only to `props.richText` and quietly skipped any shape without that prop. The rename never touched frames because they keep their label in `props.name`.

I opened https://github.com/tldraw/tldraw/pull/11689 with a fix and a unit test. For a frame, `update_shape` now writes `props.name`. For any other shape with no label, it throws "This shape cannot contain a text label", the same error `duplicate` already gives.
