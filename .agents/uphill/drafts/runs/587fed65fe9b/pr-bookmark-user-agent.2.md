Wikipedia link previews now show images from tldraw's own host.

Paste a link into tldraw.com and it unfurls the page. The sync worker then copies the preview image and favicon onto our asset host. `trySaveImage` in `packages/worker-shared/src/bookmarks.ts` does that. It sent no user agent with the image fetch. Wikimedia answers 403 to a request like that. The copy failed silently. The bookmark kept pointing at `thumb.wikimedia.org` and `en.wikipedia.org`.

I found this while working on the ChatGPT/Codex plugin. Its sandboxed view loads images only from tldraw's own hosts. If the copy fails, the plugin shows no preview.

The image fetch now sends `tldraw-bot/1.0 (+https://tldraw.com)` as its user agent. The unfurl library already did this for the page fetch. Other sites that need a user agent should work too.

Curl shows that the Wikimedia image and favicon return 403 without a user agent and 200 with this one. The test in `bookmarks.test.ts` checks that each fetch sends a `tldraw-bot/` user agent.

I haven't confirmed on the preview deploy that Cloudflare image resizing passes the user agent header on to the origin. Please check a Wikipedia link there before merging.
