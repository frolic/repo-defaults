Renaming a frame through the MCP server now works. Until now the rename reported success, but the frame kept its old name.

When I ran the `rename` op in `apply_ops` on a frame, nothing changed except `meta.agentEdit`, which got stamped. I tried four times and `get_cluster_info` always showed the old name. That tool was right, since the name had not changed.

The cause was in the `update_shape` canvas action. It wrote text to `props.richText` and silently skipped any shape without that prop. Frames keep their label in `props.name`. The text was dropped, and the op still said it worked.

Now `update_shape` writes `props.name` when the shape is a frame. If a shape has no label at all, it now throws "This shape cannot contain a text label", as `duplicate` already does. If you rename a line or an image, or `place` one with `text`, you get an op error and not a false success.

After a rename, the new frame name shows on the canvas and in `get_cluster_info`. I added two tests. One renames a frame. The other renames a line and checks that it returns an error and leaves the line as it was.
