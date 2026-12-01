This PR fixes link previews that kept pointing at Wikipedia's image hosts instead of tldraw's own. When tldraw.com unfurls a pasted link, the sync worker copies the page's preview image and favicon onto tldraw's asset host. Wikimedia answers 403 to a request without a user agent, and the image fetch in `trySaveImage` sent none. The copy failed silently, so the bookmark kept the original `thumb.wikimedia.org` and `en.wikipedia.org` URLs.

The fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. The unfurl library already sends a similar one for the page fetch. Only the image fetch was missing it. Wikipedia previews should now serve their image and favicon from tldraw's asset host, and other sites that require a user agent should work too. In curl checks, the Wikimedia image and favicon returned 403 without a user agent and 200 with this one.

I found the bug while working on a ChatGPT/Codex plugin. Its sandboxed view loads images only from tldraw's own hosts, so a failed copy showed up there as a missing preview.

The fix is in `bookmarks.ts`, and the test in `bookmarks.test.ts` now checks that every fetch sends a `tldraw-bot/` user agent.

I haven't confirmed on the preview deploy that Cloudflare image resizing forwards the user agent header to the origin. Please check a Wikipedia link there before merging.
