Link previews on tldraw.com now fetch images with a user agent. Wikipedia previews keep their image and favicon on tldraw's asset host.

When tldraw.com unfurls a pasted link, the sync worker copies the preview image and favicon to our asset host. `trySaveImage` in `packages/worker-shared/src/bookmarks.ts` made that fetch with no user agent. Wikimedia answers such requests with a 403. The copy failed silently, and bookmarks kept pointing at the original Wikimedia hosts.

The image fetch now sends `tldraw-bot/1.0 (+https://tldraw.com)`. The unfurl library already sent a similar user agent for the page fetch. Only the image fetch lacked one. Other sites that require a user agent should work too.

I found this while working on the ChatGPT/Codex plugin. Its sandboxed view loads images only from tldraw's own hosts. A failed copy showed up there as a missing preview.

With curl, the Wikimedia image and favicon return 403 without a user agent and 200 with this one. The test now checks that every image fetch sends a `tldraw-bot/` user agent.

I haven't confirmed whether Cloudflare image resizing forwards the user agent header to the origin. Please check this on the preview deploy with a Wikipedia link.
