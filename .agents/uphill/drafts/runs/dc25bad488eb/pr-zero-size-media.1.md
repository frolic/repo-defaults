Dropping an audio-only video file on the canvas no longer crashes the editor. It now shows the "Upload failed" toast. Fixes #11218.

An audio-only .webm, .mp4, or .mov file has no video track, so the browser reports its size as 0×0. tldraw built a video asset with that size. Creating the shape then threw a ValidationError, because a video shape's width must be positive. Images and custom assets with a size of 0 crashed the editor the same way.

Replacing a video or image had a related bug. It didn't catch decode failures, and it pointed the shape at the new asset before the upload finished. If the upload failed, the shape stayed on an asset with no src.

## What changed

- `MediaHelpers.getVideoSize` now rejects if the video has no dimensions, and `getAssetInfo` rejects any asset whose width or height isn't a positive number.
- Drop and replace catch these rejections and show "Upload failed". They don't show "File type is not allowed", because video/webm is an allowed type and the file only lacks a video track.
- `createShapesForAssets` skips assets with no size, so no other code path can crash the editor this way.
- On replace, a failed upload shows the toast, restores the shape's previous media, and deletes the new asset unless another shape already uses it.
- The replace handler now creates its temporary asset preview after the file decodes.

## Behavior change

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for audio-only files and now rejects. If you call it yourself, handle the rejection.

## Tests

New tests cover dropping audio-only .webm, .mp4, and .mov files, dropping an image with no size, skipping zero-size assets in `createShapesForAssets`, and replacing a video or a cropped image when the upload or decode fails.
