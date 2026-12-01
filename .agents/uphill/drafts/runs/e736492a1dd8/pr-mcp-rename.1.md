Renaming a frame through the MCP server did nothing, yet the server reported success. After a `rename` op in `apply_ops`, `get_cluster_info` still showed the old name, even after four tries. The only change was a `meta.agentEdit` stamp.

The `update_shape` canvas action caused this. It wrote text only to `props.richText`, and it skipped shapes without that prop and raised no error. Frames keep their label in `props.name`, which that code never touched. `get_cluster_info` was correct, because it returned the data as it really was.

This change makes `update_shape` write `props.name` for frames. It throws "This shape cannot contain a text label" for any other shape that has no label, the same error `duplicate` already gives. If you rename a line or an image, or call `place` with `text` on one, you now get an op error and not a false success.

After the fix, a renamed frame shows its new name on the canvas and in `get_cluster_info`. I added two tests to `ops.test.ts`. One renames a frame. The other renames a line, expects the error, and checks that the line did not change.
