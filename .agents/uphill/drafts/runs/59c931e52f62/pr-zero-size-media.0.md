Dropping an audio-only video file on the canvas no longer crashes the editor. Fixes #11218.

Before this change, dropping an audio-only `.webm` file showed "Something went wrong". The file has no video track, so `getVideoSize` returned a width and height of 0. The editor then built a 0×0 video asset. Creating the shape threw a `ValidationError` because the `w` prop of a video shape must be a positive number. Audio-only `.mp4` and `.mov` files crashed the editor the same way. Any image or custom asset with size 0 did too.

Now `getVideoSize` rejects when the video has no dimensions. `getAssetInfo` rejects any asset whose `w` or `h` is not a positive number. Drop and replace catch the rejection and show the "Upload failed" toast. They don't show "File type is not allowed", because `video/webm` is an allowed type and the file only lacks a video track. `createShapesForAssets` also skips zero-size assets. No other caller can crash the editor this way.

Replacing a video or image had two more problems. It didn't catch decode failures. It also pointed the shape at the new asset before the upload finished. A failed upload then left the shape on an asset with no `src`.

The replace handler now creates its temporary asset preview only after the file decodes. If the upload fails, it shows the toast and restores the shape's previous media. It also removes the new asset unless another shape already uses it.

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for audio-only files, and now it rejects. Any other caller that relied on the zero size needs to catch the rejection.

New tests cover audio-only drops, an image with no size, and `createShapesForAssets` skipping empty assets. They also cover failed replaces of a video and of a cropped image.
