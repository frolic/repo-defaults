Wikipedia links had no preview image because Wikimedia refused tldraw's request for it. When you paste a link, tldraw.com unfurls it and copies the page's preview image and favicon to tldraw's own asset host. Wikimedia returns a 403 if a request has no user agent. We sent none, and the failed copy showed no error.

The fix now sends a user agent with the image fetch. That user agent is `tldraw-bot/1.0 (+https://tldraw.com)`. Wikipedia previews should now load their image and favicon from tldraw's asset host instead of Wikimedia. Other sites that require a user agent should work too.

I haven't confirmed whether Cloudflare image resizing passes the user agent header to the origin on the preview deploy. If it doesn't, Wikipedia may still return a 403. Check a Wikipedia link there before you merge.

The fix is in PR https://github.com/tldraw/tldraw/pull/10984.
