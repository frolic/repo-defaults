Wikipedia links had no preview image because the copy of the image failed silently.

When tldraw.com unfurls a pasted link, the sync worker copies the page's preview image and favicon onto tldraw's own asset host. Wikimedia rejects requests without a user agent with a 403. The worker sent none, so the copy failed and nothing reported it.

The fix is in https://github.com/tldraw/tldraw/pull/10984. The image fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. Wikipedia previews should now serve their image and favicon from tldraw's asset host instead of Wikimedia. Other sites that require a user agent should work too.

I haven't confirmed on the preview deploy whether Cloudflare image resizing forwards the user agent header to the origin. If it doesn't, images that go through resizing may still get the 403.
