Link previews on tldraw.com now work for Wikipedia and other sites that need a user agent.

When you paste a link, the sync worker copies the page's preview image and favicon onto tldraw's own asset host. The image fetch in `trySaveImage` sent no user agent, and Wikimedia rejects such requests with a 403. Because the copy failed silently, bookmarks kept pointing at `thumb.wikimedia.org` and `en.wikipedia.org`. A sandboxed view that loads images only from tldraw's hosts showed those as missing previews.

The image fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. The unfurl library already sent a similar one for the page fetch. Only the image fetch lacked it. Wikipedia previews should now come from tldraw's asset host, and so should previews from other sites that require a user agent.

Curl checks showed that the Wikimedia image and favicon return 403 without a user agent and 200 with this one. The bookmarks test now checks that every fetch sends a `tldraw-bot` user agent.

I haven't confirmed on the preview deploy whether Cloudflare image resizing forwards the user agent header to the origin. Please check a Wikipedia link there before merging.
