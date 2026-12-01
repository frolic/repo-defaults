Wikipedia links had no preview image because tldraw's copy of the image failed.

When tldraw.com unfurls a pasted link, the sync worker copies the page's preview image and favicon onto tldraw's own asset host. Wikimedia returns a 403 to any request that has no user agent, and the worker sent none. The failure was silent, which left the preview without an image.

The fix adds the user agent `tldraw-bot/1.0 (+https://tldraw.com)` to the image fetch. Wikipedia previews should now serve their image and favicon from tldraw's asset host instead of Wikimedia. Other sites that require a user agent should work too.

One thing is still unconfirmed. On the preview deploy, I haven't checked whether Cloudflare image resizing forwards the user agent header to the origin. If it doesn't, the 403 may still happen there.

The fix is in https://github.com/tldraw/tldraw/pull/10984.
