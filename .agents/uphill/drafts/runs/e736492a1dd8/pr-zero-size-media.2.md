Dropping an audio-only video on the canvas no longer crashes the editor. You get the "Upload failed" toast instead. Fixes #11218.

An audio-only .webm, .mp4, or .mov file has no video track, so the browser says its size is 0×0. `getVideoSize` passed that on, and we built a 0×0 video asset. Making the shape then threw a ValidationError, because a video shape needs a positive width. Images and custom assets with size 0 crashed the editor the same way.

Replacing a video or image had a related bug. Decode failures went uncaught, and the shape pointed at the new asset before the upload finished. After a failed upload, the shape was left on an asset with no source.

## What changed

`getVideoSize` now rejects if the video has no dimensions. `getAssetInfo` rejects any asset with a zero width or height. When a drop or a replace hits either rejection, it shows "Upload failed". We don't show "File type is not allowed" here, since video/webm is allowed and the file just has no video.

Shape creation also skips zero-size assets, which protects callers this fix doesn't cover.

Replace used to show a temporary preview before the file was decoded. Now it waits for the decode. If the upload fails, it shows the toast and puts the old media back on the shape. If no other shape uses the new asset, it deletes that too.

## Behavior change

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for audio-only files, but now it rejects. If you call it directly, you need to handle that.

## Tests

I added tests for audio-only drops in all three formats and for an image with no size. Another test gives shape creation one zero-size asset and one good one, and only the good one is placed. Two more replace a video with an audio-only file, and they fail an upload. After each failed replace, the shape is back to what it was and no asset remains.
