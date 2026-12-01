Wikipedia links have no preview image because Wikimedia blocks requests without a user agent.

When you paste a link, tldraw.com unfurls it. The sync worker copies the page's preview image and favicon onto tldraw's own asset host. Wikimedia returned a 403 for that copy, and nothing reported the failure.

PR https://github.com/tldraw/tldraw/pull/10984 sends the user agent `tldraw-bot/1.0 (+https://tldraw.com)` with the image fetch. Wikipedia previews should now get their image and favicon from tldraw's asset host. Other sites that require a user agent should work as well.

I haven't confirmed yet whether Cloudflare image resizing passes the user agent on to the origin. If it doesn't, Wikimedia may keep returning the 403. The preview deploy still needs that check.
