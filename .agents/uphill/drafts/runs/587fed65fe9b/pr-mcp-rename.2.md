Renaming a frame with the MCP server's `apply_ops` now works. Before, the op reported success and the frame kept its old name.

I found this when a rename left `get_cluster_info` showing the old name, even after four tries. That tool was correct. The rename had only stamped `meta.agentEdit`.

The cause is the `update_shape` canvas action. It wrote text only to `props.richText` and silently skipped shapes without that prop. Frames store their label in `props.name`. The action never wrote it, but it still stamped `agentEdit` and reported success.

Now `update_shape` writes `props.name` for frames. Any other shape with no label throws "This shape cannot contain a text label", the same error `duplicate` gives. If you rename a line or an image, or `place` text on one, the op returns an error.

I added two tests to `ops.test.ts`. One renames a frame and checks the new name. The other renames a line and checks that it gets the error and is unchanged.
