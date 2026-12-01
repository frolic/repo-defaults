/**
 * Creates an asset record for a dropped or pasted file.
 *
 * If you don't pass an asset id, the function makes one from a hash of the file contents, so the same file always gets the same id. It then uses the asset util for the file's MIME type to build the asset.
 *
 * Assets without a width and height, such as bookmarks, skip the size check.
 *
 * @param editor - The editor that provides the asset utils.
 * @param file - The file to create an asset for.
 * @param assetId - The id for the new asset. Defaults to an id based on the file contents.
 * @returns The asset record, or null if no asset util handles the file's MIME type.
 * @throws If the asset has a width or height that is not a finite positive number, for example an audio-only video file.
 *
 * @public
 */
