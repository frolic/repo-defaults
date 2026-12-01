This PR stops the editor from crashing when you drop an audio-only video. It fixes #11218.

When you dropped an audio-only .webm file on the canvas, the editor showed "Something went wrong". The browser reports a width and height of 0 for a file with no video track. The editor built a video asset of size 0×0, and creating the shape threw a `ValidationError` because a video shape needs a positive `w`. Audio-only .mp4 and .mov files crashed the editor in the same way. So did an image or custom asset with size 0.

Now `MediaHelpers.getVideoSize` rejects a video with no dimensions. `getAssetInfo` rejects an asset if its `w` or `h` is not a positive number. Drop and replace catch the rejection and show the "Upload failed" toast. They don't show "File type is not allowed", because video/webm is an allowed type and the file only lacks video. `createShapesForAssets` also skips assets with no size, which protects every other caller.

Replacing a video or image had a related bug. The handler didn't catch decode failures, and it pointed the shape at the new asset before the upload finished. If the upload failed, the shape stayed on an asset with no `src`. The handler now creates the temporary asset preview after the file decodes. If an upload fails, it shows the toast and restores the shape's previous media. It removes the new asset too, unless another shape already uses it.

## Behavior change

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for an audio-only file, and now it rejects. If you call it yourself, handle the rejection.

## Tests

The new tests in `defaultHandleExternalFileContent.test.ts` check these cases:

- Dropping an audio-only .webm, .mp4, or .mov file shows one toast.
- Dropping an image with no size shows one toast.
- None of those drops creates a shape or an asset.
- A zero-size asset is skipped and the others are placed.
- An audio-only replacement leaves the video as it was.
- A failed upload leaves a video or a cropped image as it was.
