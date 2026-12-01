Dropping an audio-only video file on the canvas no longer crashes the editor. You now get the "Upload failed" toast. Fixes #11218.

An audio-only .webm file has no video track, so the browser reports its size as 0×0. `getVideoSize` passed that size on, and the drop handler built a 0×0 video asset. Creating the shape then threw a `ValidationError`, because a video shape needs a positive `w`. The editor showed "Something went wrong". Audio-only .mp4 and .mov files crashed it the same way, and so did any image or custom asset with size 0.

Replacing a video or image had a related bug. The handler didn't catch decode failures. It also pointed the shape at the new asset before the upload finished, so a failed upload left the shape on an asset with no `src`.

## What changes

`getVideoSize` now rejects if the video has no dimensions. `getAssetInfo` rejects any asset whose `w` or `h` is not a positive number. Drop and replace catch these rejections and show "Upload failed". They don't show "File type is not allowed", because video/webm is an allowed type and only this file lacks video.

`createShapesForAssets` also skips assets with no size. No other caller can crash the editor this way now.

If an upload fails on replace, the handler shows the toast and restores the shape's previous media. It deletes the new asset unless another shape already uses it. The handler now creates its temporary asset preview only after the file decodes.

## Behavior change

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for audio-only files and now rejects. If you call it, handle the rejection.

## Tests

The new tests drop audio-only .webm, .mp4, and .mov files and an image with no size. Every drop shows one toast and creates no shapes or assets. Other tests check that `createShapesForAssets` skips an empty asset and still places the rest. The replace tests check that an audio-only file leaves a video unchanged, and that a failed upload restores a video and a cropped image, including position and crop.
