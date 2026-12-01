/**
 * Creates an asset record for a dropped or pasted file.
 *
 * If you don't pass an asset id, the function hashes the file contents to make one, so the same file always gets the same id. It picks the asset util that matches the file's MIME type.
 *
 * @param editor - The editor that holds the asset utils.
 * @param file - The file to create an asset from.
 * @param assetId - An optional id for the new asset.
 * @returns The new asset record, or null if no asset util handles the file's MIME type.
 * @throws If the asset's width or height is not a finite positive number, for example with an audio-only video file. Assets that have no width and height, such as bookmarks, skip this check.
 *
 * @public
 */
