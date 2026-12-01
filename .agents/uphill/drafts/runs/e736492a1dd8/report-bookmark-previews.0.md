Wikimedia returned a 403 when tldraw tried to copy the preview image.

When you paste a link, tldraw.com unfurls it. The sync worker copies the page's preview image and favicon to tldraw's asset host. Wikimedia rejects any request that has no user agent. The worker sent none, and nothing reported the failure. The preview just had no image.

The image fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. With that, Wikipedia previews should load their image and favicon from tldraw's asset host, not Wikimedia. Other sites that require a user agent should work too. The fix is in PR 10984 at https://github.com/tldraw/tldraw/pull/10984

I haven't confirmed on the preview deploy whether Cloudflare image resizing forwards the user agent header to the origin. If it doesn't, images that go through resizing may still fail.
