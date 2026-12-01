Yes, it's real. The `rename` op in `apply_ops` reported success on a frame but didn't change its name.

The `update_shape` canvas action only wrote text to `props.richText`, and it silently skipped any shape without that prop. A frame rename did nothing because frames keep their label in `props.name`.

The fix makes `update_shape` write `props.name` for frames. If a shape has no label at all, `update_shape` now throws "This shape cannot contain a text label", which is the error `duplicate` already gives.

I opened https://github.com/tldraw/tldraw/pull/11689 with the fix and a unit test.
