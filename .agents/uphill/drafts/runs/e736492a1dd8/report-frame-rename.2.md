Yes, it's real. If you rename a frame through the MCP server, the call reports success but the frame keeps its old name.

The cause is in the `update_shape` canvas action. It wrote text only to `props.richText`. It skipped any shape without that prop. Frames store their label in `props.name`. The rename never reached them.

I opened https://github.com/tldraw/tldraw/pull/11689 with a fix and a unit test. For frames, `update_shape` now writes `props.name`. For any other shape with no label, it throws "This shape cannot contain a text label", the same error `duplicate` already gives.
