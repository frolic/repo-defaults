This PR stops the editor from crashing on audio-only video files (#11218).

Dropping an audio-only .webm file on the canvas showed "Something went wrong". The file has no video track, so `getVideoSize` returned 0×0. Creating the shape then failed validation, because a video shape needs a positive width. Audio-only .mp4 and .mov files crashed the same way, and so did any image or custom asset with size 0.

Now `getVideoSize` rejects when the video has no dimensions. `getAssetInfo` rejects any asset whose width or height is not a positive number. Drop and replace catch the rejection and show the "Upload failed" toast. They don't show "File type is not allowed", because video/webm is allowed but this file has no video. `createShapesForAssets` also skips zero-size assets, which keeps other callers from crashing the editor.

Replacing a video or image had a second problem. It didn't catch decode failures. It also pointed the shape at the new asset before the upload finished, so a failed upload left the shape on an asset with no src. The handler now creates its temporary preview only after the file decodes. If the upload fails, it shows the toast, restores the shape's previous media, and removes the new asset unless another shape already uses it.

`MediaHelpers.getVideoSize` is public and used to resolve `{ w: 0, h: 0 }` for audio-only files. It now rejects, which you need to handle if you call it.

New tests cover audio-only drops, images with no size, and zero-size assets in `createShapesForAssets`. They also cover failed replacements of a video and a cropped image.
