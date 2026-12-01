Renaming a frame through the MCP server's `apply_ops` did nothing, yet the op reported success.

If you ran a `rename` op on a frame, it returned success and the name stayed the same. `get_cluster_info` showed the old name even after four tries. That output was correct, because it returned the true data. The only change was a stamp on `meta.agentEdit`.

The `update_shape` canvas action wrote text only to `props.richText` and skipped any shape without it. Frames keep their label in `props.name`. The text was dropped without an error.

This PR changes `update_shape` in `canvas-ops/actions.ts`:

- If the shape is a frame, it writes `props.name`.
- If any other shape has no `richText`, it throws "This shape cannot contain a text label", the error `duplicate` already gives.

Now a `rename` op, or a `place` op with `text`, returns an op error on a line, an image or a similar shape. Before, it claimed success.

After the fix, renaming a frame shows the new name on the canvas and in `get_cluster_info`.

I added two tests in `ops.test.ts`. One renames a frame and checks `props.name`. The other renames a line, checks that it returns the error, and checks that the shape is unchanged.
