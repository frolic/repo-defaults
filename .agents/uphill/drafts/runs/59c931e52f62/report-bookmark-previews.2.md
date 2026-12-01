Wikipedia previews had no image because Wikimedia refused our request for it.

When tldraw.com unfurls a pasted link, the sync worker copies the page's preview image and favicon onto tldraw's own asset host. Wikimedia answers any request without a user agent with a 403. The worker sent none. The copy failed silently.

PR #10984 fixes this. The image fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. Wikipedia previews should now get their image and favicon from tldraw's asset host instead of Wikimedia. Other sites that require a user agent should work too.

I haven't confirmed on the preview deploy that Cloudflare image resizing forwards the user agent header to the origin. If it doesn't, the 403 will still happen there, so check a Wikipedia link on the preview first.
