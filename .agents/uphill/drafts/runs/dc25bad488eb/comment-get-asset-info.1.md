/**
 * Creates an asset record for a dropped or pasted file.
 *
 * If you don't pass an asset id, the function makes one from a hash of the file contents, so the same file always gets the same id. The asset util for the file's MIME type builds the record.
 *
 * The function checks the width and height of assets that have them. Assets without a size, such as bookmarks, are not checked.
 *
 * @param editor - The editor that provides the asset utils.
 * @param file - The file to create an asset from.
 * @param assetId - The id for the new asset. Defaults to an id based on the file contents.
 * @returns The asset record, or null if no asset util handles the file's MIME type.
 * @throws If the asset's width or height is not a finite positive number, for example for an audio-only video file.
 *
 * @public
 */
