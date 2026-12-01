Yes, it's real. The `rename` op in the MCP server's `apply_ops` reported success on frames but did not change their name.

The `update_shape` canvas action only wrote text to `props.richText`. It silently skipped any shape without that prop. Frames store their label in `props.name`, not `props.richText`. The rename never reached them and raised no error.

The fix makes `update_shape` write `props.name` for frames. For any other shape with no label, it now throws "This shape cannot contain a text label". That is the same error `duplicate` already gives.

I opened https://github.com/tldraw/tldraw/pull/11689 with the fix and a unit test.
