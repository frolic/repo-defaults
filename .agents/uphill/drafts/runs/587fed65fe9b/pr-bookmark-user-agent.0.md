This PR makes link previews for Wikipedia pages work again. The sync worker can now copy their image and favicon to tldraw's asset host.

When you paste a link, the worker copies the page's preview image and favicon to tldraw's asset host. Wikimedia returns a 403 if a request has no user agent. The image fetch sent none. The copy failed without an error. The bookmark then kept pointing at `thumb.wikimedia.org` and `en.wikipedia.org`.

Now the image fetch sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. The unfurl library already sent a similar one for the page fetch. Other sites that require a user agent should work too.

I found this while working on the ChatGPT/Codex plugin. Its sandboxed view loads images only from tldraw's own hosts. There, a failed copy looked like a missing preview.

## Testing

Curl returns 403 for the Wikimedia image and favicon without a user agent, and 200 with this one. The bookmarks test now checks the user agent on every image fetch.

I haven't confirmed on the preview deploy that Cloudflare image resizing passes the user agent on to the origin. Please check a Wikipedia link there before merging.
