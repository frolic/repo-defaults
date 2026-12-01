This PR makes Wikipedia link previews use tldraw's own copy of their image and favicon.

When you paste a link, the sync worker copies the page's preview image and favicon to tldraw's asset host. Wikimedia rejects a request with no user agent by returning a 403. The image fetch in `trySaveImage` sent no user agent, so Wikimedia refused it and nothing reported the failure. Bookmarks then pointed at the original Wikimedia URLs.

The fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. The unfurl library already sent a similar one when it fetched the page. Other sites that require a user agent should work now too.

I found this while working on a plugin that can load images only from tldraw's own hosts. In that plugin a failed copy looked like a missing preview.

The fix is in `packages/worker-shared/src/bookmarks.ts`. The updated test checks the user agent on each image fetch.

Curl checks showed that the Wikimedia image and favicon return 403 without a user agent and 200 with this one. I haven't yet confirmed on the preview deploy that Cloudflare image resizing passes the header on to the origin. Please try a Wikipedia link there.
