/**
 * Creates an asset record for a dropped or pasted file.
 *
 * If you don't pass an asset id, the id comes from a hash of the file contents, so the same file always gets the same id. The asset util for the file's MIME type builds the record. Assets without a width and height, such as bookmarks, are not checked for size.
 *
 * @param editor - The editor whose asset utils handle the file.
 * @param file - The file to turn into an asset.
 * @param assetId - The id for the new asset.
 * @returns The asset record, or null if no asset util handles the file's MIME type.
 * @throws If the asset has a width or height that is not a finite positive number, as with an audio-only video file.
 */
