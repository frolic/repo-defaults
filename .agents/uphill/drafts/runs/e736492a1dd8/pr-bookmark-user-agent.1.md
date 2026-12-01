Wikipedia link previews now get their image and favicon from tldraw's asset host. When you paste a link into tldraw.com, the sync worker copies the page's preview image and favicon over to that host. For Wikimedia the copy failed, so bookmarks kept pointing at `thumb.wikimedia.org` and `en.wikipedia.org`.

Wikimedia answers 403 if a request has no user agent. The image fetch in `trySaveImage` sent none, and nothing reported the failure. The unfurl library already sends a similar user agent when it fetches the page. Only the image fetch lacked one.

I hit this while working on the ChatGPT/Codex plugin. Its sandboxed view can only load images from tldraw's own hosts, so a failed copy looked like a missing preview.

The image fetch now sends `tldraw-bot/1.0 (+https://tldraw.com)` as its user agent. Other sites that require a user agent should work now too. The bookmarks test checks that every image fetch sends it.

With curl, the Wikimedia image and favicon return 403 without a user agent and 200 with this one.

I haven't confirmed on the preview deploy whether Cloudflare image resizing passes the user agent on to the origin. Please check a Wikipedia link there before merging.
