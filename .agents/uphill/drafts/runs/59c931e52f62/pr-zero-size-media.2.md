Dropping an audio-only video file on the canvas no longer crashes the editor. The editor now shows the "Upload failed" toast instead. This fixes #11218.

If a file has no video track, the browser reports a width and height of 0. Before, `getVideoSize` returned that size. The editor then built a 0×0 video asset. Creating the shape then threw a `ValidationError`, because a video shape's `w` must be a positive number. Audio-only .webm, .mp4, and .mov files crashed the editor this way, and so did any image or custom asset with size 0.

Replacing a video or image had a related bug. It didn't catch decode failures, and it pointed the shape at the new asset before the upload finished. If the upload failed, the shape stayed on an asset with no `src`.

## What changed

- `getVideoSize` now rejects when the video has no dimensions.
- `getAssetInfo` rejects any asset whose `w` or `h` is not a positive number.
- Drop and replace catch these rejections and show "Upload failed". They don't show "File type is not allowed", because video/webm is allowed and the file only lacks a video track.
- `createShapesForAssets` skips zero-size assets, which protects every other caller.
- Replace creates its temporary asset preview only after the file decodes.
- If a replace upload fails, the handler shows the toast and restores the shape's previous media. It also removes the new asset, unless another shape already uses it.

## Behavior change

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for audio-only files, and it now rejects. If you call it, handle the rejection.

## Tests

New tests cover audio-only drops in each format and an image with no size. They also cover skipping a zero-size asset and restoring a video and a cropped image after a failed replace.
