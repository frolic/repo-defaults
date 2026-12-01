Yes, the agent is right. Renaming a frame through the MCP server said it worked, but the frame kept its old name.

The rename goes through the `update_shape` canvas action. That action wrote a label only to `props.richText`, and it skipped every shape without that prop. Frames keep their label in `props.name`. The rename never reached them, and nothing reported an error.

I opened https://github.com/tldraw/tldraw/pull/11689 with a fix and a unit test. Now `update_shape` writes `props.name` if the shape is a frame. If the shape can't hold a label at all, it throws "This shape cannot contain a text label", the same error `duplicate` already gives.
