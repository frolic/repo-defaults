Link previews for Wikipedia pages now keep their image and favicon on tldraw's asset host.

When tldraw.com unfurls a pasted link, the sync worker copies the page's preview image and favicon to our own asset host. For Wikipedia links this copy failed silently. Bookmarks then kept pointing at `thumb.wikimedia.org` and `en.wikipedia.org`. Wikimedia answers 403 to a request with no user agent. The image fetch in `trySaveImage` sent none, although the unfurl library already sent one for the page fetch.

The image fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. Other sites that require a user agent should work too. I found the bug while working on the ChatGPT/Codex plugin. Its sandboxed view loads images only from tldraw's own hosts, so a failed copy appeared as a missing preview.

The test in `bookmarks.test.ts` now checks that every image fetch sends this user agent. With curl, the Wikimedia image and favicon return 403 without a user agent and 200 with this one.

I haven't confirmed on the preview deploy whether Cloudflare image resizing forwards the user agent header to the origin. If you check a Wikipedia link there and the preview image still comes from Wikimedia, the header isn't reaching the origin.
