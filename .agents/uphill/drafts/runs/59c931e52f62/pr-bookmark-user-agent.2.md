This PR fixes link previews for sites that reject requests without a user agent, such as Wikipedia.

When tldraw.com unfurls a pasted link, the sync worker copies the preview image and favicon onto tldraw's own asset host. The image fetch sent no user agent. Wikimedia answers that with a 403, and the copy failed without any error. The bookmark then kept pointing at `thumb.wikimedia.org` and `en.wikipedia.org`.

`trySaveImage` in `packages/worker-shared/src/bookmarks.ts` now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. The unfurl library already sends a similar one for the page fetch. Only the image fetch was missing it. The bookmarks test now checks that every fetch sends a user agent starting with `tldraw-bot/`.

I found this while working on the ChatGPT/Codex plugin. Its sandboxed view loads images only from tldraw's own hosts, which made a failed copy look like a missing preview.

With curl, the Wikimedia image and favicon return 403 without a user agent and 200 with this one. After this change, Wikipedia previews should load their image and favicon from tldraw's asset host, and so should other sites that require a user agent.

I haven't confirmed on the preview deploy whether Cloudflare image resizing forwards the user agent header to the origin. Please check a Wikipedia link there before merging.
