Wikipedia links had no preview image because Wikimedia rejects requests that have no user agent.

When tldraw.com unfurls a pasted link, the sync worker copies the page's preview image and favicon onto tldraw's own asset host. For Wikipedia links, Wikimedia answered that copy with a 403 because the fetch sent no user agent. Because nothing reported the failure, the link showed up with no preview image.

I opened https://github.com/tldraw/tldraw/pull/10984 to fix it. The image fetch now sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)`. Wikipedia previews should then serve their image and favicon from tldraw's asset host instead of Wikimedia. Other sites that require a user agent should work too.

I haven't confirmed one thing on the preview deploy. It is still unknown whether Cloudflare image resizing forwards the user agent header to the origin.
