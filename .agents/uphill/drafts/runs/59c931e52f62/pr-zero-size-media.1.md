Dropping an audio-only video on the canvas no longer crashes the editor. You now see the "Upload failed" toast instead. This fixes #11218.

An audio-only .webm file has no video track, so the browser reports its size as 0×0. The editor built a 0×0 video asset from it. Creating the shape then threw a `ValidationError`, because a video shape needs a positive width. The editor showed "Something went wrong". Audio-only .mp4 and .mov files crashed it the same way. So did any image or custom asset with size 0.

Replacing a video or image had a related problem. It did not catch decode failures. It also pointed the shape at the new asset before the upload finished. If the upload failed, the shape stayed on an asset with no `src`.

## What changes

- `MediaHelpers.getVideoSize` rejects a video with no dimensions.
- `getAssetInfo` rejects an asset whose `w` or `h` is not positive.
- Drop and replace catch these rejections and show "Upload failed".
- They don't show "File type is not allowed", because video/webm is allowed.
- `createShapesForAssets` skips assets with no size and logs an error.
- A failed replace shows the toast and restores the shape's previous media.
- It also removes the new asset unless another shape uses it.
- The replace handler creates its temporary preview only after the file decodes.

Skipping zero-size assets in `createShapesForAssets` means no other caller can crash the editor this way.

## Breaking change for `getVideoSize`

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for audio-only files, and it now rejects. If you call it yourself, catch the rejection or check for a video track first.

## Tests

New tests cover dropping audio-only .webm, .mp4, and .mov files, and dropping an image with no size. They also cover `createShapesForAssets` with a mix of empty and valid assets. Three replace tests cover an audio-only video, a failed video upload, and a failed upload of a cropped image. The last two check that the shape comes back unchanged and that no asset is left behind.
