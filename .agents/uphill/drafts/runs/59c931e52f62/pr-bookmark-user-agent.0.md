Wikipedia link previews now keep their image and favicon on tldraw's asset host.

When tldraw.com unfurls a pasted link, the sync worker copies the page's preview image and favicon onto tldraw's asset host. `trySaveImage` in `packages/worker-shared/src/bookmarks.ts` does the copy. Wikimedia answers a request with no user agent with a 403. The image fetch sent none. The copy failed silently. Bookmarks then kept pointing at the original Wikimedia hosts, `thumb.wikimedia.org` and `en.wikipedia.org`.

I found this while working on the ChatGPT/Codex plugin. Its sandboxed view can only load images from tldraw's own hosts. In that view, a failed copy looked like a missing preview.

The image fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. The unfurl library already sent a similar one for the page fetch. Only the image fetch lacked it. Other sites that require a user agent should work now too.

Curl shows the Wikimedia image and favicon return 403 without a user agent and 200 with this one. The bookmarks test now checks that every fetch sends a user agent starting with `tldraw-bot/`.

I haven't confirmed on the preview deploy whether Cloudflare image resizing forwards the user agent header to the origin. Please check a Wikipedia link there before merging.
