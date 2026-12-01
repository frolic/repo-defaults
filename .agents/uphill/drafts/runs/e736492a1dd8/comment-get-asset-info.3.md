/**
 * Creates an asset record for a dropped or pasted file.
 *
 * If you don't pass an asset id, the function makes one from a hash of the file contents, so the same file always gets the same id. It then picks the asset util for the file's MIME type to build the asset.
 *
 * @param editor - The editor to look up the asset util with.
 * @param file - The dropped or pasted file.
 * @param assetId - The id for the new asset. Defaults to an id made from a hash of the file contents.
 * @returns The new asset, or null if no asset util handles the file's MIME type.
 * @throws If the asset has a width or height that is not a finite positive number, as with an audio-only video file. Assets without a width and height, such as bookmarks, are not checked for size.
 */
