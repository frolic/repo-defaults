Dropping an audio-only video file on the canvas no longer crashes the editor. It now shows the "Upload failed" toast, and replacing a video or image no longer leaves the shape pointing at an asset with no `src`. Fixes #11218.

Before, `getVideoSize` read `videoWidth` and `videoHeight`, which are 0 for a file with no video track, so the editor built a 0×0 video asset. Creating the shape then threw a `ValidationError`, because the video shape needs a positive `w`. Audio-only .mp4 and .mov files crashed it the same way, as did any image or custom asset with size 0.

Now `getVideoSize` rejects if the video has no dimensions, and `getAssetInfo` rejects any asset whose `w` or `h` is not a positive number. Drop and replace catch the rejection and show "Upload failed". They don't show "File type is not allowed", because video/webm is an allowed type and the file only lacks a video track. `createShapesForAssets` also skips zero-size assets, so no other caller can crash the editor this way.

Replace had a second problem. It didn't catch decode failures, and it pointed the shape at the new asset before the upload finished, so a failed upload left the shape on an asset with no `src`. Now the handler creates the temporary asset preview only after the file decodes. If the upload fails, it shows the toast, restores the shape's previous media, and deletes the new asset unless another shape already uses it.

## Behavior change

`MediaHelpers.getVideoSize` is public. It used to resolve `{ w: 0, h: 0 }` for audio-only files and now rejects, so any caller that relied on the zero size needs to handle the rejection.

## Tests

The new tests cover audio-only .webm, .mp4, and .mov drops, an image with no size, and `createShapesForAssets` skipping a zero-size asset while placing the others. They also cover replace with an audio-only video, and a failed upload on replace for a video and for a cropped image, where the shape must return to its earlier state.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01NTTFRws3o88gYcKHGT3pje
