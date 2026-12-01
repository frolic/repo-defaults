Yes, it's real. The `rename` op in the MCP server's `apply_ops` reported success on a frame and left its name as it was.

The `update_shape` canvas action only wrote text to `props.richText`. It silently skipped any shape without that prop. A frame was never renamed because it stores its label in `props.name`.

I changed `update_shape` to write `props.name` for frames. If you rename a shape that has no label at all, it now throws "This shape cannot contain a text label". `duplicate` already gives the same error.

The fix and a unit test are in https://github.com/tldraw/tldraw/pull/11689.
