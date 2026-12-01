Wikipedia link previews now keep their image on tldraw's asset host. Before, they pointed at Wikimedia.

When you paste a link into tldraw.com, the sync worker copies the preview image and favicon onto our own asset host. It does this in `trySaveImage`, in `packages/worker-shared/src/bookmarks.ts`. The image fetch sent no user agent, and Wikimedia answers those requests with a 403. Nothing reported the failure. The bookmark just kept the original Wikimedia URLs, `thumb.wikimedia.org` and `en.wikipedia.org`.

The image fetch now sends `tldraw-bot/1.0 (+https://tldraw.com)` as its user agent. The unfurl library already sent a similar one for the page fetch. Only the image fetch lacked it. Other sites that require a user agent should work now as well.

I found this while working on a ChatGPT/Codex plugin. Its sandboxed view can only load images from tldraw's own hosts. There the failed copy looked like a missing preview.

## Testing

I checked with curl that the Wikimedia image and favicon return 403 without a user agent and 200 with this one. The bookmarks test now asserts that every image fetch sends a user agent starting with `tldraw-bot/`.

I haven't confirmed on the preview deploy whether Cloudflare image resizing passes the user agent on to the origin. Please check a Wikipedia link there before merging.
