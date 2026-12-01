Wikimedia rejects requests that come without a user agent, and tldraw's fetch sent none. So Wikipedia links got no preview image.

When you paste a link, tldraw.com unfurls it. The sync worker copies the page's preview image and favicon to tldraw's own asset host. For Wikipedia, Wikimedia answered that copy with a 403. Nothing reported the error, so the preview simply had no image.

I opened https://github.com/tldraw/tldraw/pull/10984 with the fix. The image fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. Wikipedia previews should now load their image and favicon from tldraw's asset host, not from Wikimedia. Other sites that require a user agent should work too.

One thing is unconfirmed. I haven't checked on the preview deploy whether Cloudflare image resizing passes the user agent header to the origin. If it drops the header, Wikimedia may still reject the request. Test a Wikipedia link there before you merge.
