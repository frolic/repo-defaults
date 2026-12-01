Link previews on tldraw.com now keep their images on tldraw's own host when the source site demands a user agent.

When you paste a link, the sync worker copies the page's preview image and favicon onto tldraw's asset host. Wikimedia rejects a request with no user agent with a 403, and the copy failed without any error. The bookmark then kept pointing at the original Wikimedia hosts instead of our copy.

The image fetch in `trySaveImage` now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. The unfurl library already sent a similar one when it fetched the page, so only the image fetch lacked it. Wikipedia previews should now serve their image and favicon from tldraw's asset host, and other sites that require a user agent should work too.

I found this while testing a plugin whose sandboxed view loads images only from tldraw's own hosts. In that view, a failed copy showed up as a missing preview.

In curl, the Wikimedia image and favicon return 403 without a user agent and 200 with this one. The bookmarks test now checks that every image fetch sends a `tldraw-bot/` user agent.

I haven't confirmed on the preview deploy whether Cloudflare image resizing forwards the user agent header to the origin. Please check a Wikipedia link there before merging.
