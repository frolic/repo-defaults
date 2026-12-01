Wikipedia link previews now keep their image and favicon on tldraw's asset host.

When you paste a link into tldraw.com, the sync worker copies the page's preview image and favicon onto our own asset host. `trySaveImage` in `packages/worker-shared/src/bookmarks.ts` does that copy. It sent no user agent with the image fetch, and Wikimedia rejects such requests with a 403. Nothing reported the failure. Bookmarks kept pointing at `thumb.wikimedia.org` and `en.wikipedia.org`.

The image fetch now sends `tldraw-bot/1.0 (+https://tldraw.com)` as its user agent. The unfurl library already did this for the page fetch, but the image fetch never had one. Other sites that require a user agent should work now too.

I found this while working on the ChatGPT/Codex plugin. Its sandboxed view loads images only from tldraw's hosts. A failed copy looked like a missing preview there.

## Testing

Curl returns 403 for the Wikimedia image and favicon without a user agent. With this one it returns 200. I also added a check to the bookmarks test that every fetch carries the header.

## Not confirmed

I haven't checked on the preview deploy whether Cloudflare image resizing forwards the user agent header to the origin. Please try a Wikipedia link there before merging.
