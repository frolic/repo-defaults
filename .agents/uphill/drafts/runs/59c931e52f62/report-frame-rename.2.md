Yes, it's real. The `rename` op in the MCP server's `apply_ops` reported success on a frame but left the name unchanged.

Frames keep their label in `props.name`. The `update_shape` canvas action only wrote text to `props.richText`. It silently skipped any shape without that prop, so frames never changed.

I opened https://github.com/tldraw/tldraw/pull/11689 with the fix and a unit test. `update_shape` now writes `props.name` for frames. If a shape has no label at all, it throws "This shape cannot contain a text label", which is the error `duplicate` already gives.
