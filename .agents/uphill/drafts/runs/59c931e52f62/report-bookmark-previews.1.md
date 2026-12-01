Wikipedia previews had no image because tldraw.com failed to copy it without reporting an error.

When you paste a link, the sync worker copies the page's preview image and favicon onto tldraw's own asset host. Wikimedia answers requests without a user agent with a 403. The worker sent no user agent, so the copy failed silently.

I opened https://github.com/tldraw/tldraw/pull/10984 to fix it. The image fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. Wikipedia previews should now serve their image and favicon from tldraw's asset host instead of Wikimedia. Other sites that require a user agent should work too.

I haven't confirmed on the preview deploy whether Cloudflare image resizing forwards the user agent header to the origin. If it doesn't, Wikipedia previews may still fail. Check one on the preview before merging.
