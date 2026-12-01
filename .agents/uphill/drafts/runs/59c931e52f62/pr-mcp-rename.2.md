This PR makes renaming a frame through the MCP server change the frame's name. Before, the rename reported success but the name stayed the same. Four retries made no difference, and `get_cluster_info` kept showing the old name.

The `update_shape` canvas action wrote text only to `props.richText` and silently skipped shapes without it. Frames keep their label in `props.name`, which the action never touched. The rename changed nothing except the `meta.agentEdit` stamp. That stamp was enough for the op to report success. `get_cluster_info` was working correctly, because it returned the true, unchanged data.

`update_shape` now writes `props.name` for frames. If any other shape has no label, it throws "This shape cannot contain a text label", the same error `duplicate` already gives. If you rename a line, image, or similar shape, or use `place` with `text` on one, the op now returns an error instead of claiming success.

Now a renamed frame shows the new name on the canvas and in `get_cluster_info`. Two new tests in `ops.test.ts` cover a frame rename and a rename on a line, which must return the error and leave the line unchanged.
