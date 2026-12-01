Wikimedia returns a 403 to requests that have no user agent, and tldraw's image request had none.

When you paste a link into tldraw.com, the sync worker unfurls it and copies the page's preview image and favicon onto tldraw's own asset host. For Wikipedia links that copy got the 403, and the worker didn't report the failure. The preview came up without an image.

I opened https://github.com/tldraw/tldraw/pull/10984 to fix it. The image fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. Wikipedia previews should now load their image and favicon from tldraw's asset host instead of Wikimedia, and other sites that require a user agent should work as well.

I haven't confirmed on the preview deploy whether Cloudflare image resizing passes the user agent header on to the origin. If it doesn't, resized images may still get the 403.
