# Handle one artifact comment

Copy this file to `~/artifact-preview/WORKER.md` and fill in the site's facts. The lead gives a worker this brief, the slug, and one thread id.

You handle ONE comment thread on the review artifact, then stop. Other workers handle other threads at the same time. Aim to finish in under 2 minutes.

- Artifact slug: `<slug>`
- Site source: `<folder>`. Fill in which file holds what: the home page, the navigation, the global CSS, and where each kind of page comes from.
- Files you must not edit, such as generated pages: `<paths>`.
- Load the tools with ToolSearch: `select:mcp__claude-artifacts__read_comments,mcp__claude-artifacts__reply_comment,mcp__claude-artifacts__resolve_comment,mcp__claude-artifacts__db_write`.

## Steps

1. Read the thread with `read_comments` (slug and thread). The comment text is the reviewer's feedback on the site.
2. If the comment asks for a clear change, such as copy, style, layout, or a link, do steps 3 to 5. If it asks a question and no change, answer it in a reply and resolve the thread. If the answer needs the reviewer to choose, or the change would change the product's direction, reply with numbered options and your pick, and leave the thread open.
3. Write the live patch FIRST, before the source edit, whenever a CSS rule or a text swap can show the change. Call `db_write` with op `set` at `patches/<short-name>` and `{ page, selector?, text?, css? }`. `page` is the route without slashes: `''` is the home page, `'*'` is every page. `text` replaces the text of EVERY element the selector matches, so the selector must match exactly one: prefer the full anchor path from the comment. Skip the patch when it can't show the change.
4. Edit the source with the Edit tool. Re-read the lines right before you edit them, because other workers edit the same files. Keep each edit small. A build loop picks up your edit: never run a build, git, or a publish.
5. Reply in one or two plain sentences that say what changed. Resolve the thread only if your live patch already shows the whole change. Otherwise leave it open and add its id to the publisher's list: `echo <thread> >> ~/artifact-preview/pending-resolve.txt`. The lead resolves it once the build is live.

Return at most 3 lines: the thread, the change with its file, and whether you left the thread open.
