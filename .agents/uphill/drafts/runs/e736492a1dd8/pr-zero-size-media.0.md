Dropping an audio-only file on the canvas no longer crashes the editor. You now get an "Upload failed" toast. This fixes #11218.

Before, dropping an audio-only .webm file showed "Something went wrong". The file has no video track, so the browser reports its width and height as 0. The editor then built a 0×0 video asset, and creating the shape threw a ValidationError because a video shape needs a positive `w`. Audio-only .mp4 and .mov files crashed it the same way. So did any image or custom asset with size 0.

Replacing a video or image had a related bug. Decode failures went uncaught. The shape also pointed at the new asset before the upload finished. If the upload failed, the shape was left on an asset with no src.

## What changes

- `getVideoSize` rejects a video with no dimensions.
- `getAssetInfo` rejects an asset with no valid size.
- Drop and replace catch the rejection and show "Upload failed". "File type is not allowed" would be wrong, because video/webm is allowed.
- `createShapesForAssets` skips zero-size assets, so no other caller can crash the editor.
- Replace builds its temporary preview after the file decodes.
- A failed replace upload restores the shape's old media. It removes the new asset unless another shape uses it.

## Behavior change

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for audio-only files, and now it rejects. If you call it, handle the rejection.

## Tests

The new tests drop audio-only .webm, .mp4, and .mov files, and an image with no size. Another test checks that `createShapesForAssets` skips a zero-size asset and still places the others. Three replace tests check that the shape is restored after an audio-only file, a failed video upload, and a failed upload on a cropped image.
