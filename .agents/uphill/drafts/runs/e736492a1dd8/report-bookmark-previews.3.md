Wikimedia rejected the request that copies the preview image.

When you paste a link, tldraw.com unfurls it. The sync worker copies the page's preview image and favicon onto tldraw's own asset host. Wikimedia returns a 403 if a request has no user agent. The worker sent none, and the copy failed without any error. That is why Wikipedia links had no preview image.

I opened https://github.com/tldraw/tldraw/pull/10984 with the fix. The image fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. Wikipedia previews should serve their image and favicon from tldraw's asset host instead of Wikimedia. Other sites that require a user agent should work too.

One thing is unconfirmed on the preview deploy. Cloudflare image resizing might not pass the user agent header to the origin. If it doesn't, Wikipedia could still return a 403.
