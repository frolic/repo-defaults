/**
 * Creates an asset record for a dropped or pasted file.
 *
 * If you don't pass an asset id, the function hashes the file contents to make one, so the same file always gets the same id. It picks the asset util that matches the file's MIME type and returns null if no asset util handles that type.
 *
 * The function checks the size of assets that have a width and height. Assets without them, such as bookmarks, are not checked.
 *
 * @param editor - The editor that holds the asset utils.
 * @param file - The file to create an asset from.
 * @param assetId - The id for the new asset. Defaults to an id made from a hash of the file contents.
 * @returns The new asset record, or null if no asset util handles the file's MIME type.
 * @throws If the asset's width or height is not a finite positive number, for example for an audio-only video file.
 */
