Dropping an audio-only video on the canvas crashed the editor with "Something went wrong" (#11218). Now you get the "Upload failed" toast instead.

Audio-only .webm, .mp4, and .mov files have no video track, so the browser reports a size of 0×0. We built a 0×0 video asset from that. Creating the shape then threw a ValidationError, because a video shape needs a positive width. Images and custom assets with size 0 crashed the editor the same way.

Replacing a video or image had a related bug. We didn't catch decode failures, and we pointed the shape at the new asset before the upload finished. If the upload failed, the shape ended up on an asset with no `src`.

## What changed

- `getVideoSize` rejects when the video has no dimensions.
- `getAssetInfo` rejects assets with a zero or invalid size.
- Drop and replace catch both and show "Upload failed".
- `createShapesForAssets` skips zero-size assets for every other caller.
- Replace makes its temporary preview after the file decodes.
- If an upload fails on replace, we restore the shape's old media.
- We also remove the new asset, unless another shape uses it.

The toast says "Upload failed" and not "File type is not allowed". `video/webm` is an allowed type, and the file only lacks a video track.

## Behavior change

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for audio-only files, and now it rejects. If you call it directly, handle the rejection.

## Tests

I added tests for dropping audio-only files and a zero-size image, for `createShapesForAssets` skipping an empty asset, and for replacing media with an audio-only file or after a failed upload. The failed-upload tests cover a video and a cropped image.
