Link previews for Wikipedia pages now keep their image and favicon on tldraw's asset host.

When tldraw.com unfurls a pasted link, the sync worker copies the page's preview image and favicon to our own asset host. Wikimedia answers 403 to any request without a user agent, and `trySaveImage` in `packages/worker-shared/src/bookmarks.ts` sent none. The copy failed without any error, so bookmarks kept pointing at `thumb.wikimedia.org` and `en.wikipedia.org`.

The image fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. The unfurl library already sends a similar one for the page fetch, so only the image fetch was missing it. Other sites that require a user agent should work too. The test in `bookmarks.test.ts` checks that every fetch carries a `tldraw-bot/` user agent.

I found this while working on the ChatGPT/Codex plugin. Its sandboxed view loads images only from tldraw's own hosts, so a failed copy showed up as a missing preview.

With curl, the Wikimedia image and favicon return 403 without a user agent and 200 with this one.

I haven't confirmed on the preview deploy that Cloudflare image resizing forwards the user agent header to the origin. Please check a Wikipedia link there before merging.
