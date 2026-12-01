Link previews for Wikipedia pages now keep their image and favicon on tldraw's asset host.

When tldraw.com unfurls a pasted link, the sync worker copies the page's preview image and favicon onto our asset host. `trySaveImage` in `packages/worker-shared/src/bookmarks.ts` does the copy. Its image fetch sent no user agent. Wikimedia answers 403 to requests without one, so the copy failed silently. Bookmarks then kept pointing at `thumb.wikimedia.org` and `en.wikipedia.org`.

I found this while working on the ChatGPT/Codex plugin. Its sandboxed view can only load images from tldraw's own hosts. A failed copy therefore showed up as a missing preview.

The image fetch now sends `tldraw-bot/1.0 (+https://tldraw.com)` as its user agent. The unfurl library already sends a similar one for the page fetch. Other sites that require a user agent should work now too. The test checks that every fetch in the bookmark flow sends a `tldraw-bot/` user agent.

With curl, the Wikimedia image and favicon return 403 without a user agent and 200 with this one.

I haven't confirmed on the preview deploy that Cloudflare image resizing forwards the user agent header to the origin. Please check a Wikipedia link there before merging.
