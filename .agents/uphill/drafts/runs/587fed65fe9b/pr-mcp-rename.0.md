Renaming a frame through the MCP server now works. Before, the rename reported success and the frame kept its old name.

The `get_cluster_info` tool still showed the old name after four tries. It was correct, because nothing had changed. The rename only stamped `meta.agentEdit` on the frame.

The `update_shape` canvas action caused this. It wrote text to `props.richText` and silently skipped any shape without that prop. Frames store their label in `props.name`, which that code never touched.

Now `update_shape` writes `props.name` for frames. A line, an image, or any other shape with no label now throws "This shape cannot contain a text label". `duplicate` already gives that error. If you rename one of those shapes, or `place` text on it, you get an op error instead of a false success.

A renamed frame now shows its new name on the canvas and in `get_cluster_info`. Two new tests in `ops.test.ts` cover renaming a frame and renaming a line.
