/**
 * Creates an asset record for a dropped or pasted file.
 *
 * If you don't pass an asset id, the function hashes the file contents to make one, so the same file always gets the same id. It then picks the asset util for the file's MIME type.
 *
 * The function checks the size of assets that have a width and height. It skips assets without them, such as bookmarks.
 *
 * @param editor - The editor that provides the asset utils.
 * @param file - The file to create the asset from.
 * @param assetId - The id for the new asset. Defaults to an id made from a hash of the file contents.
 * @returns The asset record, or null if no asset util handles the file's MIME type.
 * @throws If the asset's width or height is not a finite positive number, for example for an audio-only video file.
 *
 * @public
 */
