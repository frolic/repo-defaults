Wikipedia link previews now get their image and favicon from tldraw's asset host.

When you paste a link, the sync worker copies the page's preview image and favicon to that host. For Wikipedia the copy failed, because our image fetch sent no user agent and Wikimedia answers those with a 403. Nothing reported the failure, and bookmarks kept pointing at `thumb.wikimedia.org` and `en.wikipedia.org`.

I found this while working on a plugin whose sandboxed view loads images only from tldraw's hosts. The failed copy showed up there as a missing preview.

`trySaveImage` in `packages/worker-shared/src/bookmarks.ts` now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. The unfurl library already sent a similar one when it fetched the page, but the image fetch had none. Other sites that require a user agent should work now too.

Curl returns 403 for the Wikimedia image and favicon without a user agent, and 200 with this one. The bookmarks test also checks the header on every image fetch.

I haven't confirmed on the preview deploy whether Cloudflare image resizing passes the user agent on to the origin. Please try a Wikipedia link there before merging.
