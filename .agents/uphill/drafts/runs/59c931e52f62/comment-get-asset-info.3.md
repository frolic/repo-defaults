/**
 * Creates an asset record for a dropped or pasted file.
 *
 * If you don't pass an `assetId`, the function makes one from a hash of the file contents, so the same file always gets the same id. It then picks the asset util for the file's MIME type and returns `null` if no asset util handles that type.
 *
 * Assets without a width and height, such as bookmarks, are not checked for size.
 *
 * @param editor - The editor that holds the asset utils.
 * @param file - The file to make an asset from.
 * @param assetId - The id for the new asset. Optional.
 * @returns The new asset record, or `null` if no asset util handles the file's MIME type.
 * @throws If the asset has a width or height that is not a finite positive number, for example an audio-only video file.
 *
 * @public
 */
