Wikipedia links show no preview image because Wikimedia refuses the image request.

When you paste a link, tldraw.com copies its preview image and favicon to tldraw's own asset host. Wikimedia returns a 403 if a request has no user agent. Our sync worker sent none, and the copy failed without a warning.

PR https://github.com/tldraw/tldraw/pull/10984 fixes this. The image fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. Wikipedia previews should now load their image and favicon from tldraw's asset host. Other sites that need a user agent should work too.

I haven't checked on the preview deploy whether Cloudflare image resizing passes the user agent on to the origin. Check that before you merge. If it doesn't, the fix may not work.
