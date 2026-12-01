/**
 * Creates an asset record for a dropped or pasted file.
 *
 * If you don't pass an asset id, this function makes one from a hash of the file contents, so the same file always gets the same id. It uses the asset util for the file's MIME type, and returns null if no asset util handles that type.
 *
 * Assets without a width and height, such as bookmarks, skip the size check.
 *
 * @param editor - The editor to find the asset util with.
 * @param file - The file to make an asset from.
 * @param assetId - The id for the new asset. Defaults to an id made from the file contents.
 * @returns The new asset record, or null if no asset util handles the file's MIME type.
 * @throws If the asset has a width or height that is not a finite positive number, as an audio-only video file does.
 */
