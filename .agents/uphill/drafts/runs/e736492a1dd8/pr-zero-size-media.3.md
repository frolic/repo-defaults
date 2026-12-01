Dropping an audio-only video on the canvas now shows an "Upload failed" toast. Before, it crashed the editor.

Fixes #11218.

## Why it crashed

Dropping an audio-only .webm file showed "Something went wrong". Browsers report a width and height of 0 for a file with no video track. `getVideoSize` returned those values, so the drop built a 0×0 video asset. Creating the shape then threw a `ValidationError`, because the video shape's `w` prop must be a positive number. Audio-only .mp4 and .mov files crashed the same way. So did any image or custom asset with size 0.

Replacing a video or image had a related bug. The handler didn't catch decode failures. It also pointed the shape at the new asset before the upload finished. If the upload failed, the shape stayed on an asset with no `src`.

## What changed

`getVideoSize` now rejects when the video has no dimensions. `getAssetInfo` rejects any asset whose `w` or `h` is not a positive number. Drop and replace catch these rejections and show the "Upload failed" toast. They don't show "File type is not allowed", because video/webm is allowed and the file only lacks a video track.

`createShapesForAssets` now skips zero-size assets and logs an error. No other caller can crash the editor this way.

If an upload fails on replace, the handler shows the toast and restores the shape's previous media. It removes the new asset unless another shape already uses it. The handler now creates its temporary asset preview only after the file decodes.

## Behavior change

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for audio-only files, and it now rejects. If you call it directly and relied on the zero size, add a `catch`.

## Tests

The new tests cover dropping audio-only .webm, .mp4, and .mov files, dropping an image with no size, and `createShapesForAssets` with a mix of empty and valid assets. They also cover replacing a video with an audio-only file, and a failed upload on replace for both a video and a cropped image.
