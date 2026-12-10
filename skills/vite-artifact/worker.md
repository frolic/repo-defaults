# Handle one artifact comment

Copy this file to `~/vite-artifact/WORKER.md` and fill in the site's facts. The lead gives a worker this brief, the slug, and one thread id.

You handle ONE comment thread on the review artifact, then stop. Other workers handle other threads at the same time. Aim to finish in under 2 minutes.

- Artifact slug: `<slug>`
- Site source: `<folder>`. Fill in which file holds what: the home page, the navigation, the global CSS, and where each kind of page comes from.
- Files you must not edit, such as generated pages: `<paths>`.
- Load the tools with ToolSearch: `select:mcp__claude-artifacts__read_comments,mcp__claude-artifacts__reply_comment,mcp__claude-artifacts__resolve_comment,mcp__claude-artifacts__db_write`.

## Steps

1. Read the thread with `read_comments` (slug and thread). The comment text is the reviewer's feedback on the site.
2. If the comment asks a question and no change, answer it in a reply and resolve the thread, then stop. If the answer needs the reviewer to choose, or the change would change the product's direction, reply with numbered options and your pick, leave the thread open, and stop.
3. Edit the source with the Edit tool. Re-read the lines right before you edit them, because other workers edit the same files. Keep each edit small. A background build picks up your edit: never run a build or a publish.
4. Commit your edit at once, with only the files you edited, under the lock that all workers share: `flock ~/vite-artifact/git.lock git commit -m "<what changed>" -m "Review thread <thread>" -- <files>`. Run no other git command that writes. One commit per comment keeps each wording, so the reviewer can ask for an earlier one back. To find an earlier wording, run `git log -p -S '<words>' -- <file>`.
5. Write the patch with `db_write`: op `set` at `patches/<thread>` with `{ thread, page, selector?, text?, css? }`. Always write it, because the lead resolves the thread once a build holds the change. Add `css`, or `selector` and `text`, when they can show the change on the page now:
   - `page` is the route without slashes: `''` is the home page, `'*'` is every page.
   - `text` replaces the text of EVERY element the selector matches, so the selector must match exactly one: prefer the full anchor path from the comment.
6. Reply in one or two plain sentences that say what changed. Leave the thread open.

Return at most 3 lines: the thread, the change with its file, and whether the patch shows it now.
