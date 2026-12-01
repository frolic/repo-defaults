Dropping an audio-only video on the canvas no longer crashes the editor. It shows the "Upload failed" toast instead. This fixes #11218.

An audio-only .webm has no video track, so the browser reports it as 0×0. We built a video asset from that size. Creating the shape then threw a ValidationError because a video shape needs a positive `w`, and you saw "Something went wrong". Audio-only .mp4 and .mov files crashed the same way. So did any image or custom asset with size 0.

Replacing a video or image had a related bug. Decode failures went uncaught. We also pointed the shape at the new asset before the upload finished. If the upload failed, the shape stayed on an asset with no `src`.

### What changed

- `getVideoSize` rejects when the video has no dimensions.
- `getAssetInfo` rejects an asset with a zero or invalid size.
- Drop and replace catch these rejections and show "Upload failed". They skip "File type is not allowed" because video/webm is allowed and the file just has no video.
- `createShapesForAssets` skips zero-size assets, which protects every other caller.
- If a replace fails, the handler shows the toast and restores the shape's old media. It removes the new asset unless another shape uses it.
- The replace handler makes the temporary preview only after the file decodes.

### Behavior change

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for audio-only files, and now it rejects. If you call it and relied on that result, catch the rejection.

### Tests

New tests cover audio-only .webm, .mp4, and .mov drops, an image with no size, and a mix of empty and valid assets. Three replace tests cover an audio-only file, and a failed upload on a video and on a cropped image. They check that the shape is unchanged and that no asset is left behind.
