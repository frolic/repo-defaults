Yes, it's real. Renaming a frame through the MCP server reported success, but the frame kept its old name.

The `update_shape` canvas action only writes text to `props.richText`. It skipped shapes without that prop and didn't tell anyone. Frames store their label in `props.name` instead, so the rename never reached them.

I opened https://github.com/tldraw/tldraw/pull/11689 with the fix and a unit test. Now `update_shape` writes `props.name` when the shape is a frame. If a shape can't hold a label at all, it throws "This shape cannot contain a text label". `duplicate` already throws the same error.
