Dropping an audio-only video file on the canvas no longer crashes the editor. Fixes #11218.

## Why it crashed

The browser reports a size of 0×0 for an audio-only .webm, because it has no video track. `getVideoSize` returned that size and the editor built a 0×0 video asset. Creating the shape then threw a `ValidationError`, because the video shape needs a positive `w`. Audio-only .mp4 and .mov files crashed the same way, as did any image or custom asset with size 0.

Replacing media had a related problem. It did not catch decode failures, and it pointed the shape at the new asset before the upload finished. If the upload failed, the shape was left on an asset with no `src`.

## What changes

`getVideoSize` now rejects when the video has no dimensions, and `getAssetInfo` rejects any asset whose `w` or `h` is not a positive number. Drop and replace catch the rejection and show the "Upload failed" toast. They don't show "File type is not allowed", because video/webm is an allowed type and the file only lacks a video track.

`createShapesForAssets` also skips zero-size assets, which stops any other caller from crashing the editor this way.

When an upload fails on replace, the handler shows the toast and restores the shape's previous media. It removes the new asset unless another shape already uses it. The temporary asset preview is now created only after the file decodes.

## Behavior change for other callers

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for audio-only files and now rejects. If you call it, handle the rejection.

## Tests

New tests cover audio-only .webm, .mp4, and .mov drops, an image with no size, and `createShapesForAssets` skipping a zero-size asset. They also cover replace restoring a video and a cropped image when the upload fails, and replace with an audio-only video.
