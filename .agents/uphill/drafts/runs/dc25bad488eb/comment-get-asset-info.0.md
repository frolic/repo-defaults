/**
 * Creates an asset record for a dropped or pasted file.
 *
 * If you don't pass an asset id, the function hashes the file contents to make one, so the same file always gets the same id. It builds the asset with the asset util for the file's MIME type. Assets without a width and height, such as bookmarks, are not checked for size.
 *
 * @param editor - The editor to find the asset util in.
 * @param file - The file to create the asset from.
 * @param assetId - The id for the new asset. Defaults to an id made from the file contents.
 * @returns A promise for the new asset, or null if no asset util handles the file's MIME type.
 * @throws If the asset has a width or height that is not a finite positive number, for example an audio-only video file.
 *
 * @public
 */
