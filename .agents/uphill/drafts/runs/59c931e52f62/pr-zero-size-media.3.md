Dropping an audio-only video on the canvas no longer crashes the editor. You now see the "Upload failed" toast instead. This fixes #11218.

An audio-only .webm, .mp4, or .mov file has no video track. `getVideoSize` returned 0×0 for it, and the editor built a 0×0 video asset. Creating the shape then threw a ValidationError, because a video shape's `w` must be a positive number. An image or custom asset with size 0 crashed the editor the same way.

Now `getVideoSize` rejects when the video has no dimensions. `getAssetInfo` rejects an asset if its `w` or `h` is not positive. Drop and replace catch the rejection and show "Upload failed". They don't show "File type is not allowed", because video/webm is allowed but this file has no video. `createShapesForAssets` also skips zero-size assets to stop any other caller from crashing the editor this way.

Replace had a second problem. It didn't catch decode failures, and it pointed the shape at the new asset before the upload finished. If the upload failed, the shape was left on an asset with no src. The handler now creates its temporary preview only after the file decodes. If the upload fails, it shows the toast and restores the shape's previous media. It also removes the new asset unless another shape already uses it.

This changes behavior for other callers. `MediaHelpers.getVideoSize` is public, and it used to resolve `{ w: 0, h: 0 }` for audio-only files. It now rejects, so callers that relied on the old result need to handle the rejection.
