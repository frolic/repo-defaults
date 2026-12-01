Yes, the agent is right. Renaming a frame through the MCP server said it worked, but the frame kept its old name.

The cause was in the `update_shape` canvas action. It only wrote text to `props.richText` and skipped any shape without that prop. Frames don't have it, because they keep their label in `props.name`.

I opened https://github.com/tldraw/tldraw/pull/11689 with a fix and a unit test. Now `update_shape` writes `props.name` when the shape is a frame. If a shape has no label at all, it throws "This shape cannot contain a text label", the same error `duplicate` already gives.
