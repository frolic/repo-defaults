Dropping an audio-only video on the canvas now shows the "Upload failed" toast. Before, it crashed the editor with "Something went wrong" (#11218).

A .webm file with no video track reports a size of 0×0, and we built a video asset from that size. Creating the shape then threw a `ValidationError`, because a video shape needs a positive width. Audio-only .mp4 and .mov files crashed the editor the same way, and so did images or custom assets with size 0.

## What changes

`MediaHelpers.getVideoSize` now rejects when the video has no dimensions, and `getAssetInfo` rejects any asset whose width or height isn't a positive number. Drop and replace catch the rejection and show "Upload failed". We don't show "File type is not allowed" here, because video/webm is an allowed type and the file just has no video. `createShapesForAssets` also skips zero-size assets to protect every other caller from the crash.

Replace had a second problem. It didn't catch decode failures, and it pointed the shape at the new asset before the upload finished. If the upload failed, the shape stayed on an asset with no `src`. The handler now creates the temporary asset preview after the file decodes. If the upload fails, it shows the toast, puts the shape's previous media back, and removes the new asset unless another shape uses it.

## Behavior change

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for audio-only files, and now it rejects. If you call it, handle that rejection. I updated its JSDoc.

## Tests

I added tests for audio-only .webm, .mp4, and .mov drops, an image with size 0, and `createShapesForAssets` skipping a zero-size asset. Other tests replace a video with an audio-only file, and replace a video and a cropped image with an upload that fails. They check that the toast shows and that the shape and assets stay unchanged.
